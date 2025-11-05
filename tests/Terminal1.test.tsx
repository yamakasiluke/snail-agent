import React from "react";
import { render } from "ink-testing-library";
import { describe, it, expect, vi, beforeEach } from "vitest";
import Terminal from "../packages/cli/Terminal.jsx"; // if default export

// Mock GLMClient
vi.mock("../glmClient.js", () => ({
  GLMClient: vi.fn().mockImplementation(() => ({
    send: vi.fn().mockResolvedValue("Mock response"),
  })),
}));

describe("Terminal (Ink 6)", () => {
  let renderResult;

  beforeEach(() => {
    renderResult = render(<Terminal />);
  });

  it("renders welcome text", () => {
    const { lastFrame } = renderResult;
    expect(lastFrame()).toContain("Snail Agent");
  });

  it("shows input prompt", () => {
    const { lastFrame } = renderResult;
    expect(lastFrame()).toContain("> ");
  });

  it("accepts keyboard input", async () => {
    const { stdin, lastFrame } = renderResult;
    stdin.write("h");
    stdin.write("i");
    expect(lastFrame()).toContain("hi");
  });

  it("submits on Enter", async () => {
    const { stdin, lastFrame } = renderResult;
    stdin.write("test");
    stdin.write("\r"); // Enter
    expect(lastFrame()).toContain("> ");
  });

  it("handles backspace", async () => {
    const { stdin, lastFrame } = renderResult;
    stdin.write("abc");
    stdin.write("\b");
    expect(lastFrame()).toContain("ab");
  });
});
