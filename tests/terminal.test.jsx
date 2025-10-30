import React from "react";
import { describe, it, expect } from "vitest";
import { render } from "ink-testing-library";
import Terminal from "../ink-terminal-cli.jsx";

describe("Ink Terminal UI", () => {
  it("renders startup message", () => {
    const { lastFrame } = render(<Terminal />);
    expect(lastFrame()).toContain("Session started");
  });
});
