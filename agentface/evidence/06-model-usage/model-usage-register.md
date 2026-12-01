# Model Usage Register

This register documents the AI tools and models used to develop AgentFence, their contributions, and how their outputs were checked.

All AI-assisted development entries below are attributed to **OpenAI Codex using GPT-5.6-Luna**, based on the author's statement.

## Register

| # | Date | Tool / Interface | Model | Task | Output (commits / files) | Verification | Human Review | Source |
|---|---|---|---|---|---|---|---|---|
| 1 | 2026-11-29 | OpenAI Codex (VS Code extension) | GPT-5.6-Luna | Initial scaffold, policy engine, in-memory gateway, landing page | `db11d8f` | Not recorded | Committed by author | Author statement (2026-12-01) |
| 2 | 2026-11-29 | OpenAI Codex (VS Code extension) | GPT-5.6-Luna | PostgreSQL integration, database migrations, DB-backed gateway and seed data | `prisma/*`, `prisma.config.ts`, `server/database/client.ts`, `server/gateway/service.ts` | Record actual Prisma validation, generation, migration, type-check, build and runtime results | Author review and commit | Author statement |
| 3 | 2026-11-29 | OpenAI Codex (VS Code extension) | GPT-5.6-Luna | Dashboard authentication, sessions, login page, protected overview and authorization | `server/auth/*`, `app/login/*`, `proxy.ts`, `app/overview/page.tsx` | Record actual redirect, session, forged-cookie and password-verification results | Author review | Author statement |
| 4 | 2026-11-29 | OpenAI Codex (VS Code extension) | GPT-5.6-Luna | Self-service signup, validation, user creation and role management | `app/signup/*` | Record actual validation, successful signup and duplicate-account test results | Author review | Author statement |
| 5 | [AUTHOR TO CONFIRM DATE] 14:49 | OpenAI Codex (VS Code extension, "Codex" tab, "Work locally") | GPT-5.6-Luna | Generate `AGENTS.md` contributor guide covering project structure, commands, coding style, testing and contribution rules | `AGENTS.md`, 354 words; most likely associated with `1180047` [AUTHOR TO CONFIRM] | Codex reported `git diff --check` passed and left the unrelated `package-lock.json` change untouched | Author reviewed and committed | Screenshots `evidence/agent.png`, `evidence/agent.md file make.png` |
| 6 | 2026-11-30 – 2026-12-01 | OpenAI Codex (VS Code extension) | GPT-5.6-Luna | Console pages, API keys, approvals, users and roles, UI redesign, rate limiting, test suite and security review notes | `1180047`–`5dfdbfa` | Previous notes record `npm.cmd test`, `lint` and `build` for each change | Author reviewed and committed | Author statement (2026-12-01) |

## Usage Principles Applied

1. **AI does not make runtime security decisions.** The AgentFence policy engine uses deterministic TypeScript logic. No AI model is called in the authorization request path.
2. **AI-generated changes are verified.** Testing, type checks, linting, production builds and runtime requests are used where applicable. Reading code alone is not treated as sufficient verification.
3. **Secrets are protected.** API keys, passwords, tokens and sensitive environment values must not be exposed in AI context or committed to the repository.
4. **Evidence remains factual.** Unverifiable claims, model settings, dates and commit associations are marked for confirmation rather than invented.
5. **The author retains control.** The author reviews implementation changes and is responsible for commits, pushes and deployment decisions.

## Model Usage Details

| Model | Usage |
|---|---|
| GPT-5.6-Luna | AgentFence architecture, planning, implementation, database integration, policy engine, gateway, dashboard, testing, debugging and security improvements |




