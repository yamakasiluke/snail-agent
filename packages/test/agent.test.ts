import { Prompt } from "../core/prompt/Prompt";
import { ReActAgent } from "../core/agent/ReActAgent";

// 1️⃣ Define prompt
const prompt = new Prompt({ systemPrompt: "You are a ReAct AI agent." });
prompt.add("user", "Should I invest in AAPL today?");

// 2️⃣ Define tools/functions
const tools = {
  StockAPI: (ticker: string) => ({ [ticker]: 174.5 }),
  WeatherAPI: (city: string) => ({ [city]: "Sunny" }),
  calculateRisk: (price: number) => ({ risk: price > 150 ? "high" : "low" }),
};

// 3️⃣ Create agent
const agent = new ReActAgent(prompt, tools, { maxSteps: 5 });

// 4️⃣ Run agent
await agent.run();
