import React from "react";
import { describe, it, expect } from "vitest";
import { render } from "ink-testing-library";
import Terminal from "../ink-terminal-cli.jsx";

describe("Ink Terminal user input", () => {
  it("handles user typing and submission", async () => {
    const { lastFrame, stdin } = render(<Terminal />);

    // Simulate typing "hello"
    stdin.write("h");
    stdin.write("e");
    stdin.write("l");
    stdin.write("l");
    stdin.write("o");
    stdin.write("\r"); // Enter key

    // Wait a short delay for component update
    await new Promise((r) => setTimeout(r, 100));

    expect(lastFrame()).toMatch(/hello/i);
  });
});
