# snail-agent

A minimal, extensible code agent framework for building autonomous developer agents.

This repository contains the initial scaffolding and documentation for "snail-agent" — a simple, pragmatic code agent designed for experimentation and iterative development. The agent focuses on executing developer-style tasks (e.g., code generation, refactoring, running tests) in a safe, auditable way.

## Goals

- Provide a lightweight, modular agent core you can extend for specific use cases.
- Ship clear developer ergonomics: quickstart, tests, and development workflow.
- Prioritize safety and reproducibility: scoped execution, logging, and deterministic behavior where possible.

## Features (planned)

- Task planner + executor: decompose high-level goals into runnable steps.
- Plugin system for tools (git, shell, language models, linters, test runners).
- Audit log and replay support for debugging and reproducibility.
- Configurable security sandbox for limitating side effects.

## Who is this for

This project is for engineers and researchers who want a simple, opinionated starting point to build code agents. It's intentionally minimal so you can adapt or replace components as needed.

## Quickstart

1. Clone the repo:

```bash
git clone https://github.com/yamakasiluke/snail-agent.git
cd snail-agent
git checkout mvp
```

2. Install runtime dependencies

This project is language-agnostic at the README stage. If you add a runtime (Python/Node/Go), include the appropriate install step here (for example: `pip install -r requirements.txt` or `npm ci`).

3. Run the agent (example placeholder)

If the project includes a runnable agent entrypoint later, run it with:

```bash
# Example (replace with real command once implemented)
python -m snail_agent.main --task "describe codebase"
```

## Architecture (overview)

The core components you should expect in the agent design:

- Core: orchestrates planning, execution, and lifecycle management.
- Planner: converts high-level goals into ordered tasks/subtasks.
- Executor: executes tasks using adapters (shell, git, language model API).
- Tools/Plugins: adapters that implement concrete actions and provide capabilities.
- Storage: persistent logs, task history, and optional artifact storage.

A simple call flow:

Goal -> Planner -> Task list -> Executor -> Tool adapters -> Results -> Audit log

## Developer contract (mini spec)

This section documents the minimal interfaces and expected behavior so contributors can implement components consistently.

- Task: { id: string, name: string, input: object, status: enum, result?: object }
- Planner: function(goal: string) -> Task[]
- Executor: function(task: Task) -> TaskResult
- Tool Adapter: implements `can_handle(task)` and `run(task)` and returns structured output with metadata and logs

Error modes:

- Task failed: should return structured error with retry suggested flag.
- Adapter unavailable: surface a clear capability error to the planner.

Success criteria for a run:

- All tasks reach terminal state (success|failed) with a captured audit log.

## Development guide

- Keep the agent core small and rely on adapters for side effects.
- Add unit tests for planner and executor logic. Prefer deterministic inputs.
- Use a linter and formatters consistent with the language you pick.

Suggested files to add next:

- `src/` or `py/` implementation for the core agent.
- `examples/` with a basic end-to-end run using a dummy adapter.
- `tests/` with unit tests for planning and execution.

## Contributing

1. Open an issue to discuss large changes before implementing.
2. Work on a branch named `feature/<short-desc>` or `fix/<short-desc>`.
3. Follow the repository's code style. Add tests and documentation for new features.

## Roadmap

- MVP: core planner + executor + one dummy adapter (completed on `mvp` branch).
- v0.1: Add git adapter, basic shell adapter, and audit logging.
- v0.2: Integrate an LLM adapter with usage limits and safety checks.

## Security and safety notes

This project may execute potentially dangerous operations (shell commands, git manipulations, API calls). When building or running the agent:

- Use sandboxes and least-privilege credentials.
- Run on disposable or test repositories when experimenting.
- Keep an audit trail of every executed action and its output.

## License

This repository includes a `LICENSE` file — please review it for license terms.

## Next steps (for maintainer)

- Implement minimal core in the chosen language and add a runnable example in `examples/`.
- Add CI to run tests and linters.
- Document contributor guidelines and code of conduct if you expect outside contributors.

---

If you'd like, I can now:

- Scaffold a minimal Python agent core (planner + executor + dummy adapter) with tests and CI.
- Or scaffold a Node.js/TypeScript implementation instead. Tell me which runtime you prefer and I will create files and run tests.

Which would you like me to do next?

# Snail Agent CLI

A terminal-based LLM agent using **Ink**, **React**, and **GLM**.

## Features

- Interactive terminal UI
- Supports multiple GLM models
- Session clear & dynamic prompts
- Snapshot tests + coverage
- Auto CI/CD release to npm

---

## Installation

```bash
git clone https://github.com/<username>/snail-agent.git
cd snail-agent
npm install
cp .env.example .env
# Fill in GLM_API_KEY

```

# Start CLI

npm run dev

# Show help

./ink-terminal-cli.jsx --help

# Show version

./ink-terminal-cli.jsx --version

# Start fresh session

./ink-terminal-cli.jsx --clear

# Use a different model

./ink-terminal-cli.jsx --model glm-4-air

# Run tests

npm test

# Update snapshots

npm run test:update

# Coverage report

npm run test:coverage

![Tests](https://github.com/<YOUR_USERNAME>/<YOUR_REPO>/actions/workflows/test.yml/badge.svg)
[![codecov](https://codecov.io/gh/<YOUR_USERNAME>/<YOUR_REPO>/branch/main/graph/badge.svg)](https://codecov.io/gh/<YOUR_USERNAME>/<YOUR_REPO>)
