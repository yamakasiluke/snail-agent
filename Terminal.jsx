#!/usr/bin/env node
// ink-terminal-cli.js
// An Ink-based terminal that accepts user input, sends it to an LLM, and shows responses.
// Usage:
// 1) Create a project: mkdir ink-cli && cd ink-cli
// 2) npm init -y
// 3) npm install ink react openai dotenv
// 4) Save this file as ink-terminal-cli.js and `chmod +x ink-terminal-cli.js`
// 5) Create a .env file with OPENAI_API_KEY=sk-...
// 6) Run: node --experimental-specifier-resolution=node ink-terminal-cli.js
import defaultPrompt from "./prompt/defaultPrompt.js";
import React, { useState, useEffect, useRef } from "react";
import { render, Box, Text, useApp, useInput, Spacer } from "ink";
import OpenAI from "openai";
import { GLMClient } from "./glmClient.js";
import readline from "readline";
import dotenv from "dotenv";

dotenv.config();

/* -----------------------------
   Minimal Prompt helper class
   ----------------------------- */
class Prompt {
  constructor(systemMessage = "") {
    this.systemMessage = systemMessage.trim();
    this.messages = [];
    this.variables = {};
  }

  setVar(key, value) {
    this.variables[key] = value;
    return this;
  }

  addMessage(role, content) {
    this.messages.push({ role, content: this.applyVariables(content.trim()) });
    return this;
  }

  applyVariables(text) {
    return text.replace(/\{\{(.*?)\}\}/g, (_, key) => {
      const value = this.variables[key.trim()];
      return value !== undefined ? value : `{{${key}}}`;
    });
  }

  toPayload() {
    const payload = [];
    if (this.systemMessage) {
      payload.push({
        role: "system",
        content: this.applyVariables(this.systemMessage),
      });
    }
    payload.push(...this.messages);
    return payload;
  }
}

/* -----------------------------
   LLMClient (OpenAI simple wrapper)
   ----------------------------- */
class LLMClient {
  constructor({ apiKey, model = "gpt-4o-mini", temperature = 0.3 } = {}) {
    if (!apiKey) throw new Error("Missing OPENAI_API_KEY in environment");
    this.client = new OpenAI({ apiKey });
    this.model = model;
    this.temperature = temperature;
  }

  async send(prompt, options = {}) {
    const messages = Array.isArray(prompt) ? prompt : prompt.toPayload();
    const res = await this.client.chat.completions.create({
      model: options.model || this.model,
      temperature: options.temperature ?? this.temperature,
      messages,
    });

    const message = res.choices?.[0]?.message?.content || "";
    return message.trim();
  }
}

/* -----------------------------
   Ink UI: Terminal component
   ----------------------------- */

const SystemPrompt = `You are CODEgent, an advanced AI code assistant.\nWrite clean, well-documented production-level Node.js code.\nIf the user omits details, ask a clarifying question.`;

export function Terminal() {
  const [lines, setLines] = useState([
    {
      role: "system",
      text: "Session started. Type your prompt and press Enter. Press Ctrl+C to quit.",
    },
  ]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState("idle");
  const rlRef = useRef(null);
  const clientRef = useRef(null);

  useEffect(() => {
    // init LLM client
    const key = process.env.OPENAI_API_KEY;
    try {
      // clientRef.current = new LLMClient({ apiKey: key, model: process.env.LLM_MODEL || 'gpt-4o-mini' });
      clientRef.current = new GLMClient({
        apiKey: process.env.GLM_API_KEY,
      });
    } catch (err) {
      setLines((prev) => [
        ...prev,
        { role: "error", text: `Error: ${err.message}` },
      ]);
    }
  }, []);

  useInput((inputKey, key) => {
    // This handler is used for single-key interactions (arrow keys, etc.)
    // We rely on readline for multi-char input, so nothing here.
  });

  useEffect(() => {
    // Use node readline to capture a full line input in Ink terminal
    // We create a small prompt below and let user type, capturing Enter
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    rl.setPrompt("> ");
    rl.prompt(true);
    rl.on("line", async (line) => {
      const text = line.trim();
      if (!text) {
        rl.prompt();
        return;
      }
      // append user line
      setLines((prev) => [...prev, { role: "user", text }]);
      setStatus("thinking");
      // create prompt and send
      const prompt = new Prompt(SystemPrompt);
      prompt.addMessage("user", text);
      try {
        const client = clientRef.current;
        if (!client) throw new Error("LLM client not initialized");
        const reply = await client.send(prompt);
        setLines((prev) => [...prev, { role: "assistant", text: reply }]);
      } catch (err) {
        setLines((prev) => [
          ...prev,
          { role: "error", text: `Request failed: ${err.message}` },
        ]);
      }
      setStatus("idle");
      rl.prompt();
    });
    rlRef.current = rl;

    return () => {
      rl.close();
    };
  }, []);

  return (
    <Box
      flexDirection="column"
      padding={1}
    >
      <Box>
        <Text bold>CODEgent Ink Terminal</Text>
      </Box>
      {/* <Box
        flexDirection="column"
        padding={1}
      >
        {messages.length === 0 && <Text>{defaultPrompt.welcome}</Text>}
        {messages.map((m, i) => (
          <Text key={i}>
            {m.role === "user" ? "🧑 You: " : "🤖 LLM: "}
            {m.content}
          </Text>
        ))}
      </Box> */}
      <Box
        marginTop={1}
        flexDirection="column"
      >
        {lines.slice(-20).map((ln, idx) => (
          <Box key={idx}>
            <Text>
              {ln.role === "user"
                ? "You: "
                : ln.role === "assistant"
                ? "AI: "
                : ""}
              {ln.text}
            </Text>
          </Box>
        ))}
      </Box>
      <Box marginTop={1}>
        <Text>
          {status === "thinking"
            ? "Thinking..."
            : "Idle — type and press Enter"}
        </Text>
      </Box>
    </Box>
  );
}

// render(React.createElement(Terminal));
