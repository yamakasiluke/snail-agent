/* -----------------------------
   LLMClient (OpenAI simple wrapper)
   ----------------------------- */
import OpenAI from "openai";
import { Prompt } from "../prompt/Prompt";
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
