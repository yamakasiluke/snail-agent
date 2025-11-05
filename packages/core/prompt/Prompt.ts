// src/core/Prompt.ts
import { randomUUID } from "crypto";

export type PromptRole = "system" | "user" | "assistant" | "tool" | "function";

export interface PromptMessage {
  role: PromptRole;
  content: string;
  name?: string; // tool or function name
  metadata?: Record<string, any>;
}

export interface PromptOptions {
  systemPrompt?: string;
  maxHistory?: number;
  variables?: Record<string, string>;
  parentId?: string;
}

export class Prompt {
  id: string;
  parentId?: string;
  private messages: PromptMessage[] = [];
  private variables: Record<string, string> = {};
  private maxHistory: number;

  constructor(options?: PromptOptions) {
    this.id = randomUUID();
    this.parentId = options?.parentId;
    this.maxHistory = options?.maxHistory ?? 10;
    if (options?.systemPrompt) this.add("system", options.systemPrompt);
    if (options?.variables) this.variables = { ...options.variables };
  }

  add(
    role: PromptRole,
    content: string,
    metadata?: Record<string, any>,
    name?: string
  ) {
    const msg: PromptMessage = {
      role,
      content: this.render(content),
      metadata,
      name,
    };
    this.messages.push(msg);
    if (this.messages.length > this.maxHistory) this.messages.shift();
  }

  setVar(key: string, value: string) {
    this.variables[key] = value;
  }

  render(text: string): string {
    return text.replace(
      /\{\{(\w+)\}\}/g,
      (_, key) => this.variables[key] ?? ""
    );
  }

  /** Add a tool call output */
  addToolCall(
    toolName: string,
    result: string | object,
    metadata?: Record<string, any>
  ) {
    const content =
      typeof result === "string" ? result : JSON.stringify(result);
    this.add("tool", content, metadata, toolName);
  }

  /** Add a function call output */
  addFunctionCall(fnName: string, result: any, metadata?: Record<string, any>) {
    const content =
      typeof result === "string" ? result : JSON.stringify(result);
    this.add("function", content, metadata, fnName);
  }

  /** Get all tool calls (optionally filter by name) */
  getToolHistory(toolName?: string): PromptMessage[] {
    if (toolName)
      return this.messages.filter(
        (m) => m.role === "tool" && m.name === toolName
      );
    return this.messages.filter((m) => m.role === "tool");
  }

  /** Get all function calls (optionally filter by name) */
  getFunctionHistory(fnName?: string): PromptMessage[] {
    if (fnName)
      return this.messages.filter(
        (m) => m.role === "function" && m.name === fnName
      );
    return this.messages.filter((m) => m.role === "function");
  }

  /** Summarize tool outputs for AI reasoning */
  summarizeTools(
    toolName?: string,
    asString = true
  ): string | Record<string, any>[] {
    const tools = this.getToolHistory(toolName);
    const parsed: Record<string, any>[] = tools.map((t) => {
      try {
        return JSON.parse(t.content);
      } catch {
        return { raw: t.content };
      }
    });
    if (asString)
      return parsed
        .map((p, i) => `${tools[i].name}: ${JSON.stringify(p)}`)
        .join("\n");
    return parsed;
  }

  /** Summarize function outputs for AI reasoning */
  summarizeFunctions(
    fnName?: string,
    asString = true
  ): string | Record<string, any>[] {
    const fns = this.getFunctionHistory(fnName);
    const parsed: Record<string, any>[] = fns.map((f) => {
      try {
        return JSON.parse(f.content);
      } catch {
        return { raw: f.content };
      }
    });
    if (asString)
      return parsed
        .map((p, i) => `${fns[i].name}: ${JSON.stringify(p)}`)
        .join("\n");
    return parsed;
  }

  toChat(): PromptMessage[] {
    return this.messages.map((m) => ({
      ...m,
      content: this.render(m.content),
    }));
  }

  clone(): Prompt {
    const p = new Prompt({
      maxHistory: this.maxHistory,
      parentId: this.id,
    });
    p.messages = JSON.parse(JSON.stringify(this.messages));
    p.variables = { ...this.variables };
    return p;
  }

  clear() {
    this.messages = this.messages.filter((m) => m.role === "system");
  }

  debug() {
    console.log(
      `--- Prompt Chain ${this.id.slice(0, 8)} (Parent: ${
        this.parentId?.slice(0, 8) ?? "root"
      }) ---`
    );
    this.messages.forEach((m, i) => {
      console.log(
        `#${i} [${m.role}]${m.name ? `(${m.name})` : ""} ${m.content}`
      );
    });
  }
}
