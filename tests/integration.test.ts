import { describe, it, expect, vi, beforeEach } from "vitest";
import { Prompt } from "../packages/core/prompt/Prompt";
import { ReActAgent } from "../packages/core/agent/ReActAgent";
import { GLMClient } from "../packages/core/llm/glmClient.js";

// Mock GLMClient for integration tests
vi.mock("../glmClient.js", () => ({
  GLMClient: vi.fn().mockImplementation(() => ({
    send: vi.fn().mockImplementation((messages) => {
      // Simulate different responses based on input
      const lastMessage = messages[messages.length - 1]?.content || "";

      if (lastMessage.includes("weather")) {
        return "Weather is sunny, 72°F";
      }
      if (lastMessage.includes("stock")) {
        return "AAPL stock price: $175.50";
      }
      if (lastMessage.includes("calculate")) {
        return "Calculation result: 42";
      }
      return "I understand your request and will help you with that.";
    }),
  })),
}));

describe("Integration Tests", () => {
  let prompt: Prompt;
  let mockTools: Record<string, (...args: any[]) => Promise<any>>;

  beforeEach(() => {
    prompt = new Prompt({
      systemPrompt:
        "You are a helpful AI assistant with access to various tools.",
    });
    mockTools = {
      getWeather: vi.fn().mockResolvedValue({ temp: 72, condition: "sunny" }),
      getStockPrice: vi
        .fn()
        .mockResolvedValue({ symbol: "AAPL", price: 175.5 }),
      calculate: vi.fn().mockResolvedValue({ result: 42 }),
      searchWeb: vi.fn().mockResolvedValue({ results: ["result1", "result2"] }),
    };

    vi.clearAllMocks();
  });

  describe("Full Agent Workflow", () => {
    it("should complete a multi-step task with tools", async () => {
      prompt.add(
        "user",
        "I need to check the weather and get the stock price for AAPL"
      );

      const agent = new ReActAgent(prompt, mockTools, { maxSteps: 5 });
      await agent.run();

      // Verify tools were called
      expect(mockTools.getWeather).toHaveBeenCalledWith(
        "I need to check the weather and get the stock price for AAPL"
      );
      expect(mockTools.getStockPrice).toHaveBeenCalledWith(
        "I need to check the weather and get the stock price for AAPL"
      );

      // Verify prompt contains tool results
      const messages = prompt.toChat();
      expect(
        messages.some((msg) => msg.content.includes("Observation from"))
      ).toBe(true);
    });

    it("should handle complex reasoning with multiple tool calls", async () => {
      prompt.add(
        "user",
        "What's the weather like and should I invest in AAPL based on current conditions?"
      );

      const agent = new ReActAgent(prompt, mockTools, { maxSteps: 10 });
      await agent.run();

      // Verify multiple tools were used
      expect(mockTools.getWeather).toHaveBeenCalled();
      expect(mockTools.getStockPrice).toHaveBeenCalled();

      // Verify final answer is provided
      const messages = prompt.toChat();
      expect(messages.some((msg) => msg.content.includes("Answer:"))).toBe(
        true
      );
    });

    it("should handle error recovery gracefully", async () => {
      const errorTools = {
        ...mockTools,
        failingTool: vi.fn().mockRejectedValue(new Error("Tool failed")),
      };

      prompt.add("user", "Try the failing tool then use a working one");

      const agent = new ReActAgent(prompt, errorTools, { maxSteps: 5 });
      await agent.run();

      // Should recover from error and continue
      expect(mockTools.getWeather).toHaveBeenCalled();
      expect(errorTools.failingTool).toHaveBeenCalled();
    });

    it("should handle user conversation flow", async () => {
      // Simulate conversation
      prompt.add("user", "What's the weather like today?");
      prompt.add("assistant", "Let me check that for you.");

      const agent = new ReActAgent(prompt, mockTools, { maxSteps: 3 });
      await agent.run();

      const messages = prompt.toChat();
      expect(
        messages.some((msg) => msg.content.includes("Observation from"))
      ).toBe(true);
    });
  });

  describe("Real-world Scenarios", () => {
    it("should handle financial advisory task", async () => {
      const financialPrompt = new Prompt({
        systemPrompt:
          "You are a financial advisor. Use the available tools to provide investment advice.",
        variables: { riskLevel: "moderate" },
      });

      financialPrompt.add(
        "user",
        "I have $1000 to invest. Should I buy AAPL stock?"
      );

      const agent = new ReActAgent(financialPrompt, mockTools, { maxSteps: 5 });
      await agent.run();

      const messages = financialPrompt.toChat();
      expect(messages.some((msg) => msg.content.includes("AAPL"))).toBe(true);
      expect(messages.some((msg) => msg.content.includes("Observation"))).toBe(
        true
      );
    });

    it("should handle travel planning task", async () => {
      const travelTools = {
        getWeather: vi
          .fn()
          .mockResolvedValue({ temp: 75, condition: "partly cloudy" }),
        getFlightInfo: vi
          .fn()
          .mockResolvedValue({ price: 300, duration: "2h 30m" }),
        getHotelInfo: vi.fn().mockResolvedValue({ price: 150, rating: 4.5 }),
      };

      const travelPrompt = new Prompt({
        systemPrompt:
          "You are a travel assistant. Help users plan their trips.",
        variables: { destination: "Paris" },
      });

      travelPrompt.add(
        "user",
        "Plan a weekend trip to Paris. What's the weather like?"
      );

      const agent = new ReActAgent(travelPrompt, travelTools, { maxSteps: 5 });
      await agent.run();

      expect(travelTools.getWeather).toHaveBeenCalledWith(
        "Plan a weekend trip to Paris. What's the weather like?"
      );
      expect(travelTools.getFlightInfo).toHaveBeenCalledWith(
        "Plan a weekend trip to Paris. What's the weather like?"
      );
      expect(travelTools.getHotelInfo).toHaveBeenCalledWith(
        "Plan a weekend trip to Paris. What's the weather like?"
      );
    });

    it("should handle data analysis task", async () => {
      const dataTools = {
        fetchData: vi.fn().mockResolvedValue({ data: [1, 2, 3, 4, 5] }),
        calculateStats: vi
          .fn()
          .mockResolvedValue({ mean: 3, median: 3, mode: 3 }),
        visualizeData: vi.fn().mockResolvedValue({ chart: "bar chart" }),
      };

      const dataPrompt = new Prompt({
        systemPrompt: "You are a data analyst. Use the tools to analyze data.",
        variables: { dataset: "sales" },
      });

      dataPrompt.add("user", "Analyze the sales data and provide insights");

      const agent = new ReActAgent(dataPrompt, dataTools, { maxSteps: 5 });
      await agent.run();

      expect(dataTools.fetchData).toHaveBeenCalled();
      expect(dataTools.calculateStats).toHaveBeenCalled();
      expect(dataTools.visualizeData).toHaveBeenCalled();
    });
  });

  describe("Error Handling Integration", () => {
    it("should handle missing tools gracefully", async () => {
      prompt.add("user", "Use a tool that doesn't exist");

      const agent = new ReActAgent(prompt, {}, { maxSteps: 3 });
      await agent.run();

      const messages = prompt.toChat();
      expect(messages.some((msg) => msg.content.includes("unknown tool"))).toBe(
        true
      );
    });

    it("should handle tool execution errors", async () => {
      const errorTool = vi.fn().mockRejectedValue(new Error("Network error"));

      prompt.add("user", "Use a tool that will fail");

      const agent = new ReActAgent(prompt, { errorTool }, { maxSteps: 3 });
      await agent.run();

      const messages = prompt.toChat();
      expect(messages.some((msg) => msg.content.includes("Error:"))).toBe(true);
    });

    it("should handle malformed tool responses", async () => {
      const malformedTool = vi.fn().mockResolvedValue("Invalid JSON response");

      prompt.add("user", "Use a tool that returns malformed data");

      const agent = new ReActAgent(prompt, { malformedTool }, { maxSteps: 3 });
      await agent.run();

      const messages = prompt.toChat();
      expect(
        messages.some((msg) => msg.content.includes("Observation from"))
      ).toBe(true);
    });
  });

  describe("Performance and Scalability", () => {
    it("should handle many steps efficiently", async () => {
      const simpleTools = {
        stepCounter: vi.fn().mockResolvedValue({ step: 1 }),
      };

      prompt.add("user", "Perform many steps");

      const agent = new ReActAgent(prompt, simpleTools, { maxSteps: 20 });
      await agent.run();

      // Should complete all steps without errors
      expect(mockTools.stepCounter).toHaveBeenCalledTimes(20);
    });

    it("should handle large conversations", async () => {
      // Add many messages
      for (let i = 0; i < 50; i++) {
        prompt.add("user", `Message ${i}`);
      }

      const agent = new ReActAgent(prompt, mockTools, { maxSteps: 10 });
      await agent.run();

      const messages = prompt.toChat();
      expect(messages.length).toBeGreaterThan(50);
    });
  });

  describe("Cross-component Integration", () => {
    it("should work with real GLM client and mock tools", async () => {
      // Test with mocked GLM client
      const glmClient = new GLMClient({ apiKey: "test-key" });
      vi.mocked(glmClient.send).mockResolvedValue("Mock response");

      prompt.add("user", "Test integration with GLM client");

      const agent = new ReActAgent(prompt, mockTools, { maxSteps: 3 });
      await agent.run();

      expect(glmClient.send).toHaveBeenCalled();
      expect(mockTools.getWeather).toHaveBeenCalled();
    });

    it("should maintain prompt consistency across operations", async () => {
      prompt.add("user", "Maintain state throughout operations");

      const agent = new ReActAgent(prompt, mockTools, { maxSteps: 5 });
      await agent.run();

      const messages = prompt.toChat();
      const systemMessage = messages.find((msg) => msg.role === "system");
      expect(systemMessage?.content).toBe(
        "You are a helpful AI assistant with access to various tools."
      );
    });

    it("should handle variable rendering in tool calls", async () => {
      prompt.setVar("location", "New York");
      prompt.add("user", "What's the weather in {{location}}?");

      const agent = new ReActAgent(prompt, mockTools, { maxSteps: 3 });
      await agent.run();

      const messages = prompt.toChat();
      expect(messages.some((msg) => msg.content.includes("New York"))).toBe(
        true
      );
    });
  });
});
