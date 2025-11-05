import { Prompt, PromptRole } from "../packages/core/prompt/Prompt";
import { describe, it, expect, beforeEach } from "vitest";

describe("Prompt", () => {
  describe("constructor", () => {
    it("should create a prompt with default options", () => {
      const prompt = new Prompt();
      expect(prompt).toBeDefined();
      expect(prompt["id"]).toBeDefined();
      expect(prompt["parentId"]).toBeUndefined();
      expect(prompt["maxHistory"]).toBe(10);
      expect(prompt["variables"]).toEqual({});
      expect(prompt["messages"]).toEqual([]);
    });

    it("should create a prompt with custom options", () => {
      const options = {
        systemPrompt: "You are a helpful assistant",
        maxHistory: 5,
        variables: { name: "AI", version: "1.0" },
        parentId: "parent-id",
      };
      const prompt = new Prompt(options);
      expect(prompt["parentId"]).toBe("parent-id");
      expect(prompt["maxHistory"]).toBe(5);
      expect(prompt["variables"]).toEqual({ name: "AI", version: "1.0" });
      expect(prompt["messages"].length).toBe(1);
      expect(prompt["messages"][0].role).toBe("system");
      expect(prompt["messages"][0].content).toBe("You are a helpful assistant");
    });

    it("should create a prompt with system prompt only", () => {
      const prompt = new Prompt({ systemPrompt: "System message" });
      expect(prompt["messages"].length).toBe(1);
      expect(prompt["messages"][0].role).toBe("system");
      expect(prompt["messages"][0].content).toBe("System message");
    });

    it("should create a prompt with variables only", () => {
      const prompt = new Prompt({ variables: { key: "value" } });
      expect(prompt["variables"]).toEqual({ key: "value" });
      expect(prompt["messages"].length).toBe(0);
    });
  });

  describe("add method", () => {
    let prompt: Prompt;

    beforeEach(() => {
      prompt = new Prompt();
    });

    it("should add a message with role and content", () => {
      prompt.add("user", "Hello world");
      expect(prompt["messages"].length).toBe(1);
      expect(prompt["messages"][0]).toEqual({
        role: "user" as PromptRole,
        content: "Hello world",
      });
    });

    it("should add a message with metadata", () => {
      const metadata = { timestamp: 123456, source: "test" };
      prompt.add("assistant", "Response", metadata);
      expect(prompt["messages"][0].metadata).toEqual(metadata);
    });

    it("should add a message with name", () => {
      prompt.add("tool", "Tool result", undefined, "test-tool");
      expect(prompt["messages"][0].name).toBe("test-tool");
    });

    it("should respect maxHistory and remove oldest messages", () => {
      const prompt = new Prompt({ maxHistory: 3 });
      prompt.add("user", "Message 1");
      prompt.add("user", "Message 2");
      prompt.add("user", "Message 3");
      prompt.add("user", "Message 4");

      expect(prompt["messages"].length).toBe(3);
      expect(prompt["messages"][0].content).toBe("Message 2");
      expect(prompt["messages"][1].content).toBe("Message 3");
      expect(prompt["messages"][2].content).toBe("Message 4");
    });

    it("should not remove system messages when maxHistory is exceeded", () => {
      const prompt = new Prompt({ maxHistory: 3, systemPrompt: "System" });
      prompt.add("user", "Message 1");
      prompt.add("user", "Message 2");
      prompt.add("user", "Message 3");

      expect(prompt["messages"].length).toBe(3);
      expect(prompt["messages"][0].role).toBe("user");
      expect(prompt["messages"][1].content).toBe("Message 1");
      expect(prompt["messages"][2].content).toBe("Message 2");
    });
  });

  describe("variable rendering", () => {
    let prompt: Prompt;

    beforeEach(() => {
      prompt = new Prompt({
        variables: { name: "AI", version: "1.0", location: "test" },
      });
    });

    it("should render variables in content", () => {
      prompt.add("user", "Hello {{name}} version {{version}}");
      const messages = prompt.toChat();
      expect(messages[0].content).toBe("Hello AI version 1.0");
    });

    it("should handle undefined variables gracefully", () => {
      prompt.add("user", "Hello {{name}} from {{undefined_var}}");
      const messages = prompt.toChat();
      expect(messages[0].content).toBe("Hello AI from ");
    });

    it("should render variables in system prompt", () => {
      prompt = new Prompt({
        systemPrompt: "You are {{name}} version {{version}}",
        variables: { name: "Assistant", version: "2.0" },
      });
      expect(prompt["messages"][0].content).toBe(
        "You are Assistant version 2.0"
      );
    });

    it("should render variables in tool calls", () => {
      prompt.addToolCall("test-tool", { result: "{{name}} completed" });
      const messages = prompt.toChat();
      expect(messages[0].content).toBe('{"result":"AI completed"}');
    });
  });

  describe("tool and function methods", () => {
    let prompt: Prompt;

    beforeEach(() => {
      prompt = new Prompt();
    });

    describe("addToolCall", () => {
      it("should add a tool call string result", () => {
        prompt.addToolCall("test-tool", "tool result");
        expect(prompt["messages"][0]).toEqual({
          role: "tool" as PromptRole,
          content: "tool result",
          name: "test-tool",
        });
      });

      it("should add a tool call object result", () => {
        const result = { data: "value", count: 42 };
        prompt.addToolCall("test-tool", result);
        expect(prompt["messages"][0].content).toBe(
          '{"data":"value","count":42}'
        );
      });

      it("should add a tool call with metadata", () => {
        const metadata = { timestamp: 123456 };
        prompt.addToolCall("test-tool", "result", metadata);
        expect(prompt["messages"][0].metadata).toEqual(metadata);
      });
    });

    describe("addFunctionCall", () => {
      it("should add a function call string result", () => {
        prompt.addFunctionCall("test-fn", "function result");
        expect(prompt["messages"][0]).toEqual({
          role: "function" as PromptRole,
          content: "function result",
          name: "test-fn",
        });
      });

      it("should add a function call object result", () => {
        const result = { data: "value", success: true };
        prompt.addFunctionCall("test-fn", result);
        expect(prompt["messages"][0].content).toBe(
          '{"data":"value","success":true}'
        );
      });

      it("should add a function call with metadata", () => {
        const metadata = { timestamp: 123456 };
        prompt.addFunctionCall("test-fn", "result", metadata);
        expect(prompt["messages"][0].metadata).toEqual(metadata);
      });
    });

    describe("getToolHistory", () => {
      beforeEach(() => {
        prompt.addToolCall("tool1", "result1");
        prompt.add("user", "Some message");
        prompt.addToolCall("tool2", "result2");
        prompt.addToolCall("tool1", "result3");
      });

      it("should get all tool calls", () => {
        const tools = prompt.getToolHistory();
        expect(tools.length).toBe(3);
        expect(tools[0].name).toBe("tool1");
        expect(tools[1].name).toBe("tool2");
        expect(tools[2].name).toBe("tool1");
      });

      it("should get tool calls filtered by name", () => {
        const tools = prompt.getToolHistory("tool1");
        expect(tools.length).toBe(2);
        expect(tools[0].name).toBe("tool1");
        expect(tools[1].name).toBe("tool1");
      });

      it("should return empty array when no tools match", () => {
        const tools = prompt.getToolHistory("nonexistent");
        expect(tools).toEqual([]);
      });
    });

    describe("getFunctionHistory", () => {
      beforeEach(() => {
        prompt.addFunctionCall("fn1", "result1");
        prompt.add("user", "Some message");
        prompt.addFunctionCall("fn2", "result2");
        prompt.addFunctionCall("fn1", "result3");
      });

      it("should get all function calls", () => {
        const functions = prompt.getFunctionHistory();
        expect(functions.length).toBe(3);
        expect(functions[0].name).toBe("fn1");
        expect(functions[1].name).toBe("fn2");
        expect(functions[2].name).toBe("fn1");
      });

      it("should get function calls filtered by name", () => {
        const functions = prompt.getFunctionHistory("fn1");
        expect(functions.length).toBe(2);
        expect(functions[0].name).toBe("fn1");
        expect(functions[1].name).toBe("fn1");
      });

      it("should return empty array when no functions match", () => {
        const functions = prompt.getFunctionHistory("nonexistent");
        expect(functions).toEqual([]);
      });
    });

    describe("summarizeTools", () => {
      beforeEach(() => {
        prompt.addToolCall("weather", { temp: 25, condition: "sunny" });
        prompt.addToolCall("calculator", { result: 42 });
        prompt.addToolCall("weather", { temp: 18, condition: "cloudy" });
      });

      it("should summarize all tools as string", () => {
        const summary = prompt.summarizeTools();
        expect(typeof summary).toBe("string");
        expect(summary).toContain('weather: {"temp":25,"condition":"sunny"}');
        expect(summary).toContain('calculator: {"result":42}');
        expect(summary).toContain('weather: {"temp":18,"condition":"cloudy"}');
      });

      it("should summarize filtered tools as string", () => {
        const summary = prompt.summarizeTools("weather");
        expect(typeof summary).toBe("string");
        expect(summary).toContain('weather: {"temp":25,"condition":"sunny"}');
        expect(summary).toContain('weather: {"temp":18,"condition":"cloudy"}');
        expect(summary).not.toContain("calculator");
      });

      it("should summarize all tools as array", () => {
        const summary = prompt.summarizeTools(undefined, false);
        expect(Array.isArray(summary)).toBe(true);
        expect(summary.length).toBe(3);
        expect(summary[0]).toEqual({ temp: 25, condition: "sunny" });
      });

      it("should handle non-JSON tool content", () => {
        const p = new Prompt();
        p.addToolCall("raw-tool", "plain text result");
        const summary = p.summarizeTools();
        expect(summary).toContain('raw-tool: {"raw":"plain text result"}');
      });
    });

    describe("summarizeFunctions", () => {
      beforeEach(() => {
        prompt.addFunctionCall("getData", { items: [1, 2, 3] });
        prompt.addFunctionCall("processData", { processed: true });
        prompt.addFunctionCall("getData", { items: [4, 5] });
      });

      it("should summarize all functions as string", () => {
        const summary = prompt.summarizeFunctions();
        expect(typeof summary).toBe("string");
        expect(summary).toContain('getData: {"items":[1,2,3]}');
        expect(summary).toContain('processData: {"processed":true}');
        expect(summary).toContain('getData: {"items":[4,5]}');
      });

      it("should summarize filtered functions as string", () => {
        const summary = prompt.summarizeFunctions("getData");
        expect(typeof summary).toBe("string");
        expect(summary).toContain('getData: {"items":[1,2,3]}');
        expect(summary).toContain('getData: {"items":[4,5]}');
        expect(summary).not.toContain("processData");
      });

      it("should summarize all functions as array", () => {
        const summary = prompt.summarizeFunctions(undefined, false);
        expect(Array.isArray(summary)).toBe(true);
        expect(summary.length).toBe(3);
        expect(summary[0]).toEqual({ items: [1, 2, 3] });
      });

      it("should handle non-JSON function content", () => {
        const p = new Prompt();
        p.addFunctionCall("raw-fn", "plain text result");
        const summary = p.summarizeFunctions();
        expect(summary).toContain('raw-fn: {"raw":"plain text result"}');
      });
    });
  });

  describe("utility methods", () => {
    let prompt: Prompt;

    beforeEach(() => {
      prompt = new Prompt();
      prompt.add("system", "System message");
      prompt.add("user", "User message");
      prompt.add("assistant", "Assistant message");
    });

    describe("toChat", () => {
      it("should return all messages with rendered content", () => {
        const chat = prompt.toChat();
        expect(chat).toHaveLength(3);
        expect(chat[0].role).toBe("system");
        expect(chat[0].content).toBe("System message");
        expect(chat[1].role).toBe("user");
        expect(chat[1].content).toBe("User message");
      });

      it("should render variables in toChat output", () => {
        prompt.setVar("name", "AI");
        prompt.add("user", "Hello {{name}}");
        const chat = prompt.toChat();
        expect(chat[chat.length - 1].content).toBe("Hello AI");
      });
    });

    describe("setVar", () => {
      it("should set a variable", () => {
        prompt.setVar("key", "value");
        expect(prompt["variables"]).toEqual({ key: "value" });
      });

      it("should update an existing variable", () => {
        prompt.setVar("key", "old");
        prompt.setVar("key", "new");
        expect(prompt["variables"]).toEqual({ key: "new" });
      });
    });

    describe("clone", () => {
      it("should create a deep copy of the prompt", () => {
        prompt.setVar("key", "value");
        prompt.add("user", "Test message");

        const clone = prompt.clone();
        expect(clone).not.toBe(prompt);
        expect(clone["id"]).not.toBe(prompt["id"]);
        expect(clone["parentId"]).toBe(prompt["id"]);
        expect(clone["maxHistory"]).toBe(prompt["maxHistory"]);
        expect(clone["variables"]).toEqual(prompt["variables"]);
        expect(clone["messages"]).toEqual(prompt["messages"]);
      });

      it("should not affect original when clone is modified", () => {
        const clone = prompt.clone();
        clone.add("user", "New message");
        clone.setVar("key", "new-value");

        expect(prompt["messages"]).toHaveLength(3);
        expect(prompt["variables"]).toEqual({});
        expect(clone["messages"]).toHaveLength(4);
        expect(clone["variables"]).toEqual({ key: "new-value" });
      });
    });

    describe("clear", () => {
      it("should remove all non-system messages", () => {
        prompt.clear();
        expect(prompt["messages"]).toHaveLength(1);
        expect(prompt["messages"][0].role).toBe("system");
        expect(prompt["messages"][0].content).toBe("System message");
      });

      it("should keep system message even after adding more messages", () => {
        prompt.add("user", "User message 1");
        prompt.add("user", "User message 2");
        prompt.clear();
        expect(prompt["messages"]).toHaveLength(1);
        expect(prompt["messages"][0].role).toBe("system");
      });
    });

    describe("debug", () => {
      it("should log debug information", () => {
        // This is a hard test to verify debug method since it uses console.log
        // We'll just call it to ensure it doesn't throw
        expect(() => prompt.debug()).not.toThrow();
      });
    });
  });

  describe("edge cases", () => {
    it("should handle empty strings in content", () => {
      const prompt = new Prompt();
      prompt.add("user", "");
      expect(prompt["messages"][0].content).toBe("");
    });

    it("should handle null/undefined in add method", () => {
      const prompt = new Prompt();
      // @ts-ignore - testing edge case
      prompt.add(null, "test");
      // @ts-ignore - testing edge case
      prompt.add("user", null);
      expect(prompt["messages"].length).toBe(2);
    });

    it("should handle complex nested variables", () => {
      const prompt = new Prompt({
        variables: { user: { name: "AI", config: { level: 5 } } },
      });
      prompt.add("user", "{{user.name}} with level {{user.config.level}}");
      const messages = prompt.toChat();
      expect(messages[0].content).toBe("AI with level 5");
    });
  });
});
