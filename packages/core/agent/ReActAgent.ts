import { Prompt } from "../prompt/Prompt";

type ToolFn = (...args: any[]) => Promise<any> | any;

interface ToolRegistry {
  [name: string]: ToolFn;
}

interface AgentOptions {
  maxSteps?: number;
}

export class ReActAgent {
  private prompt: Prompt;
  private tools: ToolRegistry;
  private maxSteps: number;

  constructor(
    prompt: Prompt,
    tools: ToolRegistry = {},
    options?: AgentOptions
  ) {
    this.prompt = prompt;
    this.tools = tools;
    this.maxSteps = options?.maxSteps ?? 5;
  }

  /** Run the reasoning-action loop */
  async run() {
    for (let step = 0; step < this.maxSteps; step++) {
      // 🧠 Step 1: Generate or simulate next action
      const lastMessage = this.prompt.toChat().slice(-1)[0];
      const nextAction = await this.simulateLLMDecision(lastMessage, step);

      if (!nextAction) {
        this.prompt.add("assistant", "No further action needed. Stopping.");
        break;
      }

      // ⚙️ Step 2: Execute tool/function call if needed
      if (nextAction.type === "tool" || nextAction.type === "function") {
        const fn = this.tools[nextAction.name];
        if (!fn) {
          this.prompt.add(
            "assistant",
            `Error: unknown tool/function '${nextAction.name}'`
          );
          continue;
        }

        const result = await fn(...(nextAction.args ?? []));
        this.prompt.addToolCall(nextAction.name, result);

        // 🪞 Step 3: Add observation
        this.prompt.add(
          "assistant",
          `Observation from ${nextAction.name}: ${JSON.stringify(result)}`
        );
      } else if (nextAction.type === "answer") {
        this.prompt.add("assistant", `Answer: ${nextAction.content}`);
        break;
      }
    }

    // ✅ Print everything at the end
    this.prompt.debug();
  }

  /** Simulate LLM Reasoning (replace with actual LLM call later) */
  private async simulateLLMDecision(
    lastMessage: any,
    step: number
  ): Promise<any> {
    // If first step, always start with a reasoning thought
    if (step === 0) {
      this.prompt.add(
        "assistant",
        "Thought: I should check stock prices for AAPL."
      );
      return { type: "tool", name: "StockAPI", args: ["AAPL"] };
    }

    const content = lastMessage?.content ?? "";

    if (content.includes("Observation from StockAPI")) {
      this.prompt.add(
        "assistant",
        "Thought: Based on stock data, I can make a recommendation."
      );
      return {
        type: "answer",
        content: "AAPL looks stable. Recommend holding position.",
      };
    }

    return null;
  }
}
