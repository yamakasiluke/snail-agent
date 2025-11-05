import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

import { Prompt } from "../prompt/Prompt";

/**
 * GLMClient - Compatible with Prompt.toPayload()
 * Works with Zhipu AI's OpenAI-style API endpoint.
 */
export interface GLMClientOptions {
  apiKey?: string;
  model?: string;
  baseUrl?: string;
}

export class GLMClient {
  private apiKey: string;
  private model: string;
  private baseUrl: string;

  /**
   * @param {object} options
   * @param {string} options.apiKey - Your Zhipu GLM API key
   * @param {string} [options.model="glm-4"] - Model name (e.g., glm-4, glm-4-air)
   * @param {string} [options.baseUrl="https://open.bigmodel.cn/api/paas/v4/chat/completions"]
   */
  constructor({
    apiKey = process.env.GLM_API_KEY,
    model = "glm-4.5-air",
    baseUrl = "https://open.bigmodel.cn/api/paas/v4/chat/completions",
  }: GLMClientOptions = {}) {
    if (!apiKey) throw new Error("Missing GLM_API_KEY in environment");
    this.apiKey = apiKey;
    this.model = model;
    this.baseUrl = baseUrl;
  }

  /**
   * Send a chat completion request
   * @param {Prompt|object[]} prompt - Either Prompt instance or messages array
   * @returns {Promise<string>} - Assistant's reply text
   */
  async send(prompt: Prompt | any[]): Promise<string> {
    const messages = Array.isArray(prompt) ? prompt : prompt.toChat();

    try {
      const res = await axios.post(
        this.baseUrl,
        { model: this.model, messages },
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            "Content-Type": "application/json",
          },
        }
      );

      const reply = res.data?.choices?.[0]?.message?.content || "";
      return reply.trim();
    } catch (err) {
      console.error("GLM Request Error:", err.response?.data || err.message);
      throw err;
    }
  }
}
