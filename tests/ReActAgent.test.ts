import { describe, it, expect, vi, beforeEach } from "vitest";
import { Prompt } from "../packages/core/prompt/Prompt";
import { ReActAgent } from "../packages/core/agent/ReActAgent";

describe("ReActAgent", () => {
  let prompt: Prompt;
  let mockTools: Record<string, (...args: any[]) => Promise<any>>;

  beforeEach(() => {
    prompt = new Prompt({ systemPrompt: "You are a ReAct AI agent." });
    mockTools = {
      stockAPI: vi.fn().mockResolvedValue({ price: 150.5, change: "+2.5%" }),
      weatherAPI: vi.fn().mockResolvedValue({ temp: 72, condition: "sunny" }),
      calculator: vi.fn().mockResolvedValue({ result: 42 }),
      errorTool: vi.fn().mockRejectedValue(new Error("Tool failed")),
    };
  });

  describe("constructor", () => {
    it("should create agent with default options", () => {
      const agent = new ReActAgent(prompt);
      expect(agent).toBeDefined();
    });

    it("should create agent with custom maxSteps", () => {
      const agent = new ReActAgent(prompt, {}, { maxSteps: 10 });
      // Access private method to test (not ideal but for testing)
      expect((agent as any).maxSteps).toBe(10);
    });
  });

  describe("run method", () => {
    it("should complete single step with answer", async () => {
      prompt.add("user", "What is 2+2?");
      const agent = new ReActAgent(
        prompt,
        { calculator: mockTools.calculator },
        { maxSteps: 1 }
      );

      await agent.run();

      expect(mockTools.calculator).toHaveBeenCalledWith("2+2");
      const messages = prompt.toChat();
      expect(messages.some((msg) => msg.content.includes("Answer:"))).toBe(
        true
      );
    });

    it("should handle tool execution and continue", async () => {
      prompt.add("user", "Check the weather");
      const agent = new ReActAgent(
        prompt,
        { weatherAPI: mockTools.weatherAPI },
        { maxSteps: 3 }
      );

      await agent.run();

      expect(mockTools.weatherAPI).toHaveBeenCalledWith("Check the weather");
      const messages = prompt.toChat();
      expect(
        messages.some((msg) => msg.content.includes("Observation from"))
      ).toBe(true);
    });

    it("should handle tool errors gracefully", async () => {
      prompt.add("user", "Use error tool");
      const agent = new ReActAgent(
        prompt,
        { errorTool: mockTools.errorTool },
        { maxSteps: 2 }
      );

      await agent.run();

      const messages = prompt.toChat();
      expect(
        messages.some((msg) => msg.content.includes("unknown tool/function"))
      ).toBe(false);
      expect(messages.some((msg) => msg.content.includes("Error:"))).toBe(true);
    });

    it("should respect maxSteps limit", async () => {
      prompt.add("user", "Complex task");
      const agent = new ReActAgent(prompt, {}, { maxSteps: 1 });

      await agent.run();

      const messages = prompt.toChat();
      // Should have limited steps due to maxSteps
      expect(messages.length).toBeLessThanOrEqual(4);
    });

    it("should stop when no further action is needed", async () => {
      prompt.add("user", "Simple question");
      const agent = new ReActAgent(prompt, {}, { maxSteps: 5 });

      await agent.run();

      const messages = prompt.toChat();
      expect(
        messages.some((msg) => msg.content.includes("No further action needed"))
      ).toBe(true);
    });
  });

  describe("simulateLLMDecision", () => {
    let agent: ReActAgent;

    beforeEach(() => {
      agent = new ReActAgent(prompt);
    });

    it("should return tool call on first step", async () => {
      const decision = await (agent as any).simulateLLMDecision(
        { content: "" },
        0
      );
      expect(decision).toEqual({
        type: "tool",
        name: "StockAPI",
        args: ["AAPL"],
      });
    });

    it("should return answer when stock observation detected", async () => {
      prompt.add("assistant", 'Observation from StockAPI: {"AAPL": 174.5}');
      const decision = await (agent as any).simulateLLMDecision(
        prompt.toChat()[0],
        1
      );
      expect(decision).toEqual({
        type: "answer",
        content: "AAPL looks stable. Recommend holding position.",
      });
    });

    it("should return null when no action is needed", async () => {
      prompt.add("assistant", "Some other message");
      const decision = await (agent as any).simulateLLMDecision(
        prompt.toChat()[0],
        1
      );
      expect(decision).toBeNull();
    });

    it("should handle empty last message", async () => {
      const decision = await (agent as any).simulateLLMDecision(undefined, 1);
      expect(decision).toBeNull();
    });
  });

  describe("tool integration", () => {
    it("should execute tools with proper arguments", async () => {
      prompt.add("user", "Calculate 5*3");
      const agent = new ReActAgent(
        prompt,
        { calculator: mockTools.calculator },
        { maxSteps: 2 }
      );

      await agent.run();

      expect(mockTools.calculator).toHaveBeenCalledWith("5*3");
    });

    it("should handle missing tools gracefully", async () => {
      prompt.add("user", "Use nonexistent tool");
      const agent = new ReActAgent(prompt, {}, { maxSteps: 2 });

      await agent.run();

      const messages = prompt.toChat();
      expect(
        messages.some((msg) => msg.content.includes("unknown tool/function"))
      ).toBe(true);
    });

    it("should add tool calls to prompt history", async () => {
      prompt.add("user", "Check stock");
      const agent = new ReActAgent(
        prompt,
        { stockAPI: mockTools.stockAPI },
        { maxSteps: 2 }
      );

      await agent.run();

      const toolMessages = prompt.toChat().filter((msg) => msg.role === "tool");
      expect(toolMessages.length).toBeGreaterThan(0);
      expect(toolMessages[0].name).toBe("stockAPI");
    });

    it("should handle async tool results", async () => {
      const asyncTool = vi.fn().mockResolvedValue({ async: true });
      prompt.add("user", "Use async tool");
      const agent = new ReActAgent(prompt, { asyncTool }, { maxSteps: 2 });

      await agent.run();

      expect(asyncTool).toHaveBeenCalled();
      const messages = prompt.toChat();
      expect(
        messages.some((msg) =>
          msg.content.includes("Observation from asyncTool")
        )
      ).toBe(true);
    });
  });

  describe("edge cases", () => {
    it("should handle empty tools object", async () => {
      prompt.add("user", "Any message");
      const agent = new ReActAgent(prompt, {}, { maxSteps: 1 });

      await agent.run();

      const messages = prompt.toChat();
      expect(
        messages.some((msg) => msg.content.includes("No further action needed"))
      ).toBe(true);
    });

    it("should handle complex tool arguments", async () => {
      const complexTool = vi.fn().mockResolvedValue({ result: "success" });
      prompt.add("user", "Complex request");
      const agent = new ReActAgent(prompt, { complexTool }, { maxSteps: 2 });

      await agent.run();

      expect(complexTool).toHaveBeenCalledWith("Complex request");
    });

    it("should handle tool functions that throw errors", async () => {
      prompt.add("user", "Use error tool");
      const agent = new ReActAgent(
        prompt,
        { errorTool: mockTools.errorTool },
        { maxSteps: 2 }
      );

      await agent.run();

      const messages = prompt.toChat();
      expect(messages.some((msg) => msg.content.includes("Error:"))).toBe(true);
    });

    it("should handle large number of steps", async () => {
      const manyStepsAgent = new ReActAgent(prompt, {}, { maxSteps: 10 });
      prompt.add("user", "Long running task");

      await manyStepsAgent.run();

      const messages = prompt.toChat();
      expect(messages.length).toBeGreaterThan(0);
    });
  });

  describe("prompt management", () => {
    it("should maintain prompt state throughout execution", async () => {
      const initialMessageCount = prompt.toChat().length;
      prompt.add("user", "Test prompt management");
      const agent = new ReActAgent(
        prompt,
        { calculator: mockTools.calculator },
        { maxSteps: 2 }
      );

      await agent.run();

      const finalMessages = prompt.toChat();
      expect(finalMessages.length).toBeGreaterThan(initialMessageCount);
    });

    it("should preserve system prompt", async () => {
      const agent = new ReActAgent(prompt, {}, { maxSteps: 1 });

      await agent.run();

      const messages = prompt.toChat();
      const systemMessage = messages.find((msg) => msg.role === "system");
      expect(systemMessage?.content).toBe("You are a ReAct AI agent.");
    });
  });
});
