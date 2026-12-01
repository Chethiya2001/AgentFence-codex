# AI-assisted development workflows

This file describes how AI coding agents were used to build AgentFence. The Claude Code workflow is described from its recorded session. The section for other agents (such as OpenAI Codex) is a template for the author to complete. Its contents can't be confirmed from the repository alone.

## Project rules given to every agent

`AGENTS.md` is read automatically by coding agents. It has held two kinds of rules:

1. **Next.js agent rules** (written by `next dev`): Next.js 16 has breaking changes, so read the bundled docs in `node_modules/next/dist/docs/` before writing code. This mattered in practice: it led to `proxy.ts` instead of middleware, and to the `<Suspense>` requirement for session reads under `cacheComponents`.
2. **"Repository Guidelines"** (generated with OpenAI Codex; see the screenshots in this folder): where code lives (`app/`, `components/`, `server/`, `prisma/`, `tests/`, `docs/`), commands, style (TypeScript, two spaces, double quotes, kebab-case files), and rules: validate untrusted input with Zod, keep authorization fail-closed, add focused tests for security behavior, run `npm test`, `lint` and `build` before submitting.

## Workflow A: Claude Code (VS Code extension, model Claude Opus 5.5)

Recorded session, 2026-11-29 to 2026-12-01. Same loop for every task:

1. **Explore first.** Read `package.json`, schema, services, pages, `.env` variable *names* (values redacted) and the relevant Next.js docs before editing.
2. **Make the change** in small, reviewable files (schema → config → client → auth → pages).
3. **Verify against the real system**, not only with type checks:
   - `prisma validate` / `generate` / `migrate dev` against the live Supabase database
   - `tsc --noEmit`, `eslint`, `next build`
   - start the production server and exercise it with `curl` (redirects, gateway decisions, idempotent replay, auth failures, security headers)
   - submit forms the way a browser does to test validation and redirects (signup)
   - for deployment: a **clean `npm ci` + `next build` in an isolated copy with no `.env`**, simulating Vercel
4. **Clean up test data** created during verification (for example, the test signup organization was deleted).
5. **Report honestly**, including what could not be verified. Example: the login server action couldn't be called directly with `curl`, so the session path was verified by creating a real session row instead, and the user was asked to test the login form in a browser.

Tasks completed this way: database and migrations, session auth, login, route protection, signup, Vercel readiness, diagnosis of the Vercel `P1001` failure, and this evidence pack.

Guardrails observed: no secrets printed (database URL hosts only, with credentials masked); no commits or pushes unless requested; the harness blocked a too-broad process-kill command, which was replaced with one that stopped only the test server's port.

## Workflow B: OpenAI Codex (GPT-5.6-Luna)

Commits 1 and 4–10 in the [timeline](implementation-timeline.md) were produced with **OpenAI Codex using GPT-5.6-Luna** (author statement, 2026-12-01). This matches the previous evidence notes (2026-11-30), which used Windows `npm.cmd` commands from Codex's local environment.

**Confirmed by screenshot** (`evidence/agent.png`, `evidence/agent.md file make.png`): OpenAI Codex in the VS Code extension ("Codex" tab, "Work locally", model shown as "5.6 Terra Light") generated `AGENTS.md`. The prompt was a structured spec: title, 200–400 words, required sections, tone. Codex worked for 56 s, produced a 354-word guide, ran `git diff --check`, and left an unrelated `package-lock.json` change alone. The author then reviewed it.

Remaining commits:

- **Tool and model:** OpenAI Codex (VS Code extension), GPT-5.6-Luna
- **Tasks / commits:** `db11d8f` (initial scaffold), `25b76cd`–`5dfdbfa` (console pages, API keys, approvals, UI, users and roles, rate limiting, test suite, security review notes)
- **How tasks were prompted** (issue-style prompts, step plans, …): …
- **How output was verified** (tests, lint, build, manual review): from the previous notes, every change ran `npm.cmd test`, `npm.cmd run lint` and `npm.cmd run build`.
- **Human review and corrections made:** …

## Human role (all workflows)

The author set the product direction, chose the features at each step (for example, "connect this with db with migrations", "cannot open /overview without login", "if client want make new account", "prepare this app to deploy to Vercel"), reviewed and committed every change, and ran the Vercel deploy.
