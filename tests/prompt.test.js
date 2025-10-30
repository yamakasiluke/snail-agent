import { describe, it, expect } from "vitest";
import Prompt from "../prompt.js";

describe("Prompt class", () => {
    it("applies variables correctly", () => {
        const prompt = new Prompt("Hello {{name}}!");
        prompt.setVar("name", "Liang");
        expect(prompt.toPayload()[0].content).toBe("Hello Liang!");
    });

    it("adds messages in correct order", () => {
        const prompt = new Prompt();
        prompt.addMessage("user", "Hi");
        prompt.addMessage("assistant", "Hello");
        const payload = prompt.toPayload();
        expect(payload[0].role).toBe("user");
        expect(payload[1].role).toBe("assistant");
    });
});
