import { describe, it, expect, vi } from "vitest";
import axios from "axios";
import { GLMClient } from "../packages/core/llm/glmClient.js";

vi.mock("axios");

describe("GLMClient", () => {
    it("sends a proper chat request", async () => {
        axios.post.mockResolvedValueOnce({
            data: { choices: [{ message: { content: "Hello!" } }] },
        });

        const glm = new GLMClient({ apiKey: "test-key" });
        const reply = await glm.send([{ role: "user", content: "Hi" }]);

        expect(axios.post).toHaveBeenCalled();
        expect(reply).toBe("Hello!");
    });
});
