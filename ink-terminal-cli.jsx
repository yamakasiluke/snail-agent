#!/usr/bin/env node
import React from "react";
import { render } from "ink";
import { Command } from "commander";
import { Terminal } from "./packages/cli/Terminal.jsx"; // your main Ink component
import pkg from "./package.json" assert { type: "json" };

const program = new Command();

program
  .name("snail-agent")
  .description("CLI terminal for LLM agents")
  .version(pkg.version, "-v, --version", "output the current version")
  .helpOption("-h, --help", "display help for command");

program.option("-c, --clear", "clear previous session on start");

program.parse(process.argv);

const options = program.opts();

// Optional: clear screen if requested
if (options.clear) {
  console.clear();
}

// Render the Ink terminal
render(<Terminal />);
