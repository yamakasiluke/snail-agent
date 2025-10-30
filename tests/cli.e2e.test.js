import { describe, it, expect } from "vitest";
import { execa } from "execa";

describe("CLI integration", () => {
    it("runs CLI and prints startup", async () => {
        const { stdout } = await execa("tsx", ["ink-terminal-cli.jsx"], {
            timeout: 5000,
            reject: false,
        });
        expect(stdout).toContain("Session started");
    });
});
