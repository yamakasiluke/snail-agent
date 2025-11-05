/* -----------------------------
   LLMClient (OpenAI simple wrapper)
   ----------------------------- */
import OpenAI from "openai";
import { Prompt } from "../prompt/Prompt";

export interface LLMClientOptions {
  apiKey: string;
  model?: string;
  temperature?: number;
}

export interface LLMClientSendOptions {
  model?: string;
  temperature?: number;
}

export class LLMClient {
  private client: OpenAI;
  private model: string;
  private temperature: number;

  constructor({ apiKey, model = "gpt-4o-mini", temperature = 0.3 }: LLMClientOptions = {}) {
    if (!apiKey) throw new Error("Missing OPENAI_API_KEY in environment");
    this.client = new OpenAI({ apiKey });
    this.model = model;
    this.temperature = temperature;
  }

  async send(prompt: Prompt | any[], options: LLMClientSendOptions = {}): Promise<string> {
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