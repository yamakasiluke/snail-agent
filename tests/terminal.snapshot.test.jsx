import React from "react";
import { describe, it, expect } from "vitest";
import { render } from "ink-testing-library";
import Terminal from "../ink-terminal-cli.jsx";

describe("Ink Terminal snapshot", () => {
  it("matches the initial UI layout", () => {
    const { lastFrame } = render(<Terminal />);
    expect(lastFrame()).toMatchSnapshot();
  });

  it("updates after user input", async () => {
    const { lastFrame, stdin } = render(<Terminal />);

    stdin.write("h");
    stdin.write("i");
    stdin.write("\r");

    await new Promise((r) => setTimeout(r, 100));

    expect(lastFrame()).toMatchSnapshot();
  });
});
