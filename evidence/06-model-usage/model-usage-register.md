# Model Usage Register

This register records the AI tools and model labels attributed to AgentFence work, along with the available verification evidence. Attribution is based on the implementation timeline, recorded sessions, screenshots, and author statements; these sources do not provide a complete prompt or review log for every change.

## Register

| # | Date | Tool / Interface | Model as recorded | Task | Output (commits / files) | Verification evidence | Source |
|---|---|---|---|---|---|---|---|---|
| 1 | 2026-11-29 | OpenAI Codex (VS Code extension) | GPT-5.6-Luna | Initial scaffold, policy engine, in-memory gateway, landing page | `db11d8f` | Per-commit verification not recorded | Author statement (2026-12-01); see [timeline](../03-codex-implementation/implementation-timeline.md) |
| 2 | 2026-11-29 | Claude Code | Claude Opus 5.5 | PostgreSQL integration, migrations, DB-backed gateway and seed; session auth, login, signup | `19b24b5` | Recorded Prisma checks, migrations, build and runtime checks are summarized in [test evidence](../04-testing-and-debugging/test-evidence.md) | Recorded session/workflow; per-file review details not captured | [Timeline](../03-codex-implementation/implementation-timeline.md), [workflow](../03-codex-implementation/codex-workflows.md) |
| 3 | 2026-11-30 | OpenAI Codex (VS Code extension, "Work locally") | "5.6 Terra Light" (screenshot UI label) | Generate `AGENTS.md` contributor guide | `AGENTS.md`; associated with `1180047` in the timeline | Screenshot records a 354-word guide and `git diff --check`; author reviewed it | Author review recorded | `evidence/agent.png`, `evidence/agent.md file make.png`; [timeline](../03-codex-implementation/implementation-timeline.md) |
| 4 | 2026-11-30 – 2026-12-01 | OpenAI Codex (VS Code extension) | GPT-5.6-Luna | Console pages, API keys, approvals, UI, users/roles, rate limiting, tests and security improvements | `25b76cd`–`5dfdbfa` | Prior notes report `npm.cmd test`, `npm.cmd run lint`, and `npm.cmd run build`; consolidated outcomes in [test evidence](../04-testing-and-debugging/test-evidence.md) and [verification results](../05-security-and-quality/verification-results.md) | Per-commit review details not fully recorded | Author statement (2026-12-01); [timeline](../03-codex-implementation/implementation-timeline.md) |
| 5 | 2026-12-01 | Claude Code | Claude Opus 5.5 | Vercel readiness changes and evidence-pack restructuring | `d8ce68d`; this evidence pack | Clean build simulation recorded as passing; successful Vercel redeploy remains pending | Recorded session/workflow; per-file review details not captured | [Timeline](../03-codex-implementation/implementation-timeline.md), [debugging history](../04-testing-and-debugging/debugging-history.md) |

## Usage Principles Applied

1. **AI does not make runtime security decisions.** The AgentFence policy engine uses deterministic TypeScript logic. No AI model is called in the authorization request path.
2. **AI-generated changes are verified.** Testing, type checks, linting, production builds and runtime requests are used where applicable. Reading code alone is not treated as sufficient verification.
3. **Secrets are protected.** API keys, passwords, tokens and sensitive environment values must not be exposed in AI context or committed to the repository.
4. **Evidence remains factual.** Unverifiable claims, model settings, dates and commit associations are marked for confirmation rather than invented.
5. **The author retains control.** The author reviews implementation changes and is responsible for commits, pushes and deployment decisions.

## Model Usage Details

| Model | Usage |
|---|---|
| GPT-5.6-Luna | Codex contributions attributed by author statement: initial scaffold and policy engine, then console, gateway and security improvements |
| "5.6 Terra Light" | Model label shown in the Codex screenshot for the `AGENTS.md` task; not assumed to be the same as GPT-5.6-Luna |
| Claude Opus 5.5 | Claude Code contributions attributed in the implementation timeline: database/auth work, Vercel readiness, and evidence-pack restructuring |




