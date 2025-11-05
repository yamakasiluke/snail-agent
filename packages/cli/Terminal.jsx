#!/usr/bin/env node
import React, { useState, useEffect, useRef } from "react";
import { render, Box, Text, useInput } from "ink";
import { GLMClient } from "../core/llm/glmClient.js";
import { Prompt } from "../core/prompt/Prompt.js";
import readline from "readline";
import dotenv from "dotenv";

dotenv.config();

const SystemPrompt = `You are CODEgent, an advanced AI code assistant.
Write clean, well-documented production-level Node.js code.
If the user omits details, ask clarifying questions.`;

export function Terminal() {
  const [lines, setLines] = useState([
    {
      role: "system",
      text: "Session started. Type your prompt and press Enter. Press Ctrl+C to quit.",
    },
  ]);
  const [status, setStatus] = useState("idle");
  const rlRef = useRef(null);
  const clientRef = useRef(null);

  useEffect(() => {
    try {
      clientRef.current = new GLMClient({
        apiKey: process.env.GLM_API_KEY || process.env.OPENAI_API_KEY,
      });
    } catch (err) {
      setLines((prev) => [
        ...prev,
        { role: "error", text: `Error initializing client: ${err.message}` },
      ]);
    }
  }, []);

  useEffect(() => {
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

      setLines((prev) => [...prev, { role: "user", text }]);
      setStatus("thinking");

      const prompt = new Prompt({ systemPrompt: SystemPrompt });
      prompt.add("user", text);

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
    return () => rl.close();
  }, []);

  useInput(() => {}); // Ink requires useInput even if unused

  return (
    <Box
      flexDirection="column"
      padding={1}
    >
      <Text bold>💻 CODEgent Ink Terminal</Text>
      <Box
        marginTop={1}
        flexDirection="column"
      >
        {lines.slice(-20).map((ln, idx) => (
          <Box key={idx}>
            <Text>
              {ln.role === "user"
                ? "🧑 You: "
                : ln.role === "assistant"
                ? "🤖 AI: "
                : ln.role === "error"
                ? "⚠️ Error: "
                : ""}
              {ln.text}
            </Text>
          </Box>
        ))}
      </Box>
      <Box marginTop={1}>
        <Text>
          {status === "thinking"
            ? "🤔 Thinking..."
            : "⌨️ Idle — type and press Enter"}
        </Text>
      </Box>
    </Box>
  );
}

// render(React.createElement(Terminal));
