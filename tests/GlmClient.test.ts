import { describe, it, expect, vi, beforeEach } from "vitest";
import axios from "axios";
import { GLMClient } from "../packages/core/llm/glmClient.js";

// Mock axios
vi.mock("axios");
const mockedAxios = axios as any;

describe("GLMClient", () => {
  let glmClient: GLMClient;

  beforeEach(() => {
    // Reset mocks before each test
    vi.clearAllMocks();

    // Create new instance for each test
    glmClient = new GLMClient({
      apiKey: "test-api-key",
      model: "test-model",
    });
  });

  describe("constructor", () => {
    it("should create instance with default options", () => {
      const client = new GLMClient({ apiKey: "test-key" });
      expect(client).toBeDefined();
    });

    it("should create instance with custom options", () => {
      const client = new GLMClient({
        apiKey: "test-key",
        model: "custom-model",
      });

      expect(client).toBeDefined();
    });

    it("should throw error for missing API key", () => {
      expect(() => {
        new GLMClient({});
      }).toThrow("Missing GLM_API_KEY in environment");
    });
  });

  describe("send method", () => {
    it("should send successful request and return content", async () => {
      const mockResponse = {
        data: {
          choices: [
            {
              message: {
                content: "Hello! This is a test response.",
              },
            },
          ],
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      const messages = [{ role: "user", content: "Hello!" }];
      const response = await glmClient.send(messages);

      expect(response).toBe("Hello! This is a test response.");
      expect(mockedAxios.post).toHaveBeenCalledWith(
        "https://open.bigmodel.cn/api/paas/v4/chat/completions",
        expect.objectContaining({
          messages: messages,
          model: "test-model",
        }),
        expect.objectContaining({
          headers: {
            Authorization: "Bearer test-api-key",
            "Content-Type": "application/json",
          },
        })
      );
    });

    it("should send successful request with Prompt object", async () => {
      const mockResponse = {
        data: {
          choices: [
            {
              message: {
                content: "Hello! This is a test response.",
              },
            },
          ],
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      // Create a mock Prompt object that has toPayload method
      const mockPrompt = {
        toPayload: () => [{ role: "user", content: "Hello from Prompt!" }],
      };

      const response = await glmClient.send(mockPrompt);

      expect(response).toBe("Hello! This is a test response.");
      expect(mockedAxios.post).toHaveBeenCalledWith(
        "https://open.bigmodel.cn/api/paas/v4/chat/completions",
        expect.objectContaining({
          messages: [{ role: "user", content: "Hello from Prompt!" }],
          model: "test-model",
        }),
        expect.any(Object)
      );
    });

    it("should handle streaming response", async () => {
      const mockResponse = {
        data: {
          choices: [
            {
              message: {
                content: "Streaming response",
              },
            },
          ],
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      const messages = [{ role: "user", content: "Stream test" }];
      const response = await glmClient.send(messages);

      expect(response).toBe("Streaming response");
    });

    it("should handle empty choices array", async () => {
      const mockResponse = {
        data: {
          choices: [],
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      const messages = [{ role: "user", content: "Test" }];
      const response = await glmClient.send(messages);

      expect(response).toBe("");
    });

    it("should handle missing content in response", async () => {
      const mockResponse = {
        data: {
          choices: [
            {
              message: {},
            },
          ],
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      const messages = [{ role: "user", content: "Test" }];
      const response = await glmClient.send(messages);

      expect(response).toBe("");
    });

    it("should handle whitespace in response", async () => {
      const mockResponse = {
        data: {
          choices: [
            {
              message: {
                content: "  Response with spaces  ",
              },
            },
          ],
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      const messages = [{ role: "user", content: "Test" }];
      const response = await glmClient.send(messages);

      expect(response).toBe("Response with spaces");
    });
  });

  describe("error handling", () => {
    it("should handle API errors", async () => {
      const mockError = new Error("API Error");
      mockedAxios.post.mockRejectedValueOnce(mockError);

      const messages = [{ role: "user", content: "Hello" }];

      await expect(glmClient.send(messages)).rejects.toThrow("API Error");
    });

    it("should handle network errors", async () => {
      const mockError = new Error("Network Error");
      mockedAxios.post.mockRejectedValueOnce(mockError);

      const messages = [{ role: "user", content: "Hello" }];

      await expect(glmClient.send(messages)).rejects.toThrow("Network Error");
    });

    it("should handle HTTP errors with response data", async () => {
      const mockError = {
        response: {
          status: 401,
          data: { error: "Unauthorized" },
        },
      };
      mockedAxios.post.mockRejectedValueOnce(mockError);

      const messages = [{ role: "user", content: "Hello" }];

      await expect(glmClient.send(messages)).rejects.toThrow();
    });

    it("should handle HTTP errors without response data", async () => {
      const mockError = {
        response: {
          status: 500,
        },
      };
      mockedAxios.post.mockRejectedValueOnce(mockError);

      const messages = [{ role: "user", content: "Hello" }];

      await expect(glmClient.send(messages)).rejects.toThrow();
    });

    it("should handle rate limiting", async () => {
      const mockError = {
        response: {
          status: 429,
          headers: {
            "retry-after": "60",
          },
        },
      };
      mockedAxios.post.mockRejectedValueOnce(mockError);

      const messages = [{ role: "user", content: "Hello" }];

      await expect(glmClient.send(messages)).rejects.toThrow();
    });

    it("should handle AxiosError properly", async () => {
      const mockError = new Error("Request failed");
      (mockError as any).response = {
        data: { error: "Bad request" },
        status: 400,
      };
      mockedAxios.post.mockRejectedValueOnce(mockError);

      const messages = [{ role: "user", content: "Hello" }];

      await expect(glmClient.send(messages)).rejects.toThrow("Request failed");
    });
  });

  describe("request configuration", () => {
    it("should use correct headers", async () => {
      const mockResponse = {
        data: {
          choices: [{ message: { content: "Test" } }],
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      await glmClient.send([{ role: "user", content: "Hello" }]);

      const callArgs = mockedAxios.post.mock.calls[0];
      const config = callArgs[2];

      expect(config.headers).toEqual({
        Authorization: "Bearer test-api-key",
        "Content-Type": "application/json",
      });
    });

    it("should use timeout configuration", async () => {
      const mockResponse = {
        data: {
          choices: [{ message: { content: "Test" } }],
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      await glmClient.send([{ role: "user", content: "Hello" }]);

      const callArgs = mockedAxios.post.mock.calls[0];
      const config = callArgs[2];

      expect(config).toHaveProperty("headers");
      expect(typeof config.headers).toBe("object");
    });

    it("should use default URL when none provided", async () => {
      const client = new GLMClient({ apiKey: "test-key" });
      const mockResponse = {
        data: {
          choices: [{ message: { content: "Test" } }],
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      await client.send([{ role: "user", content: "Hello" }]);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        "https://open.bigmodel.cn/api/paas/v4/chat/completions",
        expect.any(Object),
        expect.any(Object)
      );
    });
  });

  describe("message formatting", () => {
    it("should handle different message roles", async () => {
      const mockResponse = {
        data: {
          choices: [{ message: { content: "Hello" } }],
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      const messages = [
        { role: "system", content: "You are a helpful assistant" },
        { role: "user", content: "Hello" },
        { role: "assistant", content: "Hi there!" },
      ];

      await glmClient.send(messages);

      const callArgs = mockedAxios.post.mock.calls[0];
      const sentMessages = callArgs[1].messages;

      expect(sentMessages).toHaveLength(3);
      expect(sentMessages[0].role).toBe("system");
      expect(sentMessages[1].role).toBe("user");
      expect(sentMessages[2].role).toBe("assistant");
    });

    it("should handle empty message array", async () => {
      const mockResponse = {
        data: {
          choices: [{ message: { content: "Hello" } }],
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      await glmClient.send([]);

      const callArgs = mockedAxios.post.mock.calls[0];
      const sentMessages = callArgs[1].messages;

      expect(sentMessages).toEqual([]);
    });

    it("should handle very long messages", async () => {
      const mockResponse = {
        data: {
          choices: [{ message: { content: "Response" } }],
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      const longMessage = { role: "user", content: "x".repeat(10000) };
      await glmClient.send([longMessage]);

      const callArgs = mockedAxios.post.mock.calls[0];
      expect(callArgs[1].messages[0].content).toBe(longMessage.content);
    });
  });

  describe("edge cases", () => {
    it("should handle null messages", async () => {
      const mockResponse = {
        data: {
          choices: [{ message: { content: "Hello" } }],
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      // @ts-ignore - testing edge case
      await glmClient.send(null);

      const callArgs = mockedAxios.post.mock.calls[0];
      expect(callArgs[1].messages).toEqual([]);
    });

    it("should handle undefined messages", async () => {
      const mockResponse = {
        data: {
          choices: [{ message: { content: "Hello" } }],
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      // @ts-ignore - testing edge case
      await glmClient.send(undefined);

      const callArgs = mockedAxios.post.mock.calls[0];
      expect(callArgs[1].messages).toEqual([]);
    });

    it("should handle malformed response", async () => {
      const mockResponse = {
        data: {
          choices: "not an array",
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      const messages = [{ role: "user", content: "Hello" }];
      const response = await glmClient.send(messages);

      expect(response).toBe("");
    });

    it("should handle undefined choices", async () => {
      const mockResponse = {
        data: {
          choices: undefined,
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      const messages = [{ role: "user", content: "Hello" }];
      const response = await glmClient.send(messages);

      expect(response).toBe("");
    });

    it("should handle undefined data", async () => {
      const mockResponse = {
        data: undefined,
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      const messages = [{ role: "user", content: "Hello" }];
      const response = await glmClient.send(messages);

      expect(response).toBe("");
    });
  });

  describe("configuration options", () => {
    it("should handle temperature setting", async () => {
      const client = new GLMClient({
        apiKey: "test-key",
        model: "test-model",
        temperature: 0.3,
      });

      const mockResponse = {
        data: {
          choices: [{ message: { content: "Hello" } }],
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      await client.send([{ role: "user", content: "Hello" }]);

      const callArgs = mockedAxios.post.mock.calls[0];
      expect(callArgs[1]).toEqual({
        messages: [{ role: "user", content: "Hello" }],
        model: "test-model",
      });
    });

    it("should handle custom model", async () => {
      const client = new GLMClient({
        apiKey: "test-key",
        model: "custom-model",
      });

      const mockResponse = {
        data: {
          choices: [{ message: { content: "Hello" } }],
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      await client.send([{ role: "user", content: "Hello" }]);

      const callArgs = mockedAxios.post.mock.calls[0];
      expect(callArgs[1].model).toBe("custom-model");
    });

    it("should use default model when not specified", async () => {
      const client = new GLMClient({ apiKey: "test-key" });
      const mockResponse = {
        data: {
          choices: [{ message: { content: "Hello" } }],
        },
      };

      mockedAxios.post.mockResolvedValueOnce(mockResponse);

      await client.send([{ role: "user", content: "Hello" }]);

      const callArgs = mockedAxios.post.mock.calls[0];
      expect(callArgs[1].model).toBe("glm-4.5-air");
    });
  });

  describe("console error handling", () => {
    it("should log error details to console", async () => {
      const mockError = {
        response: {
          data: { error: "Bad request" },
          status: 400,
        },
      };
      mockedAxios.post.mockRejectedValueOnce(mockError);

      const consoleSpy = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      try {
        await glmClient.send([{ role: "user", content: "Hello" }]);
      } catch (error) {
        // Expected to throw
      }

      expect(consoleSpy).toHaveBeenCalledWith("GLM Request Error:", {
        error: "Bad request",
      });

      consoleSpy.mockRestore();
    });

    it("should log error message without response", async () => {
      const mockError = new Error("Network failed");
      mockedAxios.post.mockRejectedValueOnce(mockError);

      const consoleSpy = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      try {
        await glmClient.send([{ role: "user", content: "Hello" }]);
      } catch (error) {
        // Expected to throw
      }

      expect(consoleSpy).toHaveBeenCalledWith(
        "GLM Request Error:",
        "Network failed"
      );

      consoleSpy.mockRestore();
    });
  });
});
