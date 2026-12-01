# AI-assisted development workflows

This file summarizes the AI-assisted workflows recorded for AgentFence. Details are attributed to recorded sessions, screenshots, the implementation timeline, and author statements; missing prompt or review details are called out rather than inferred.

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

## Workflow B: OpenAI Codex

The [implementation timeline](implementation-timeline.md) attributes commits 1 and 4–10 to **OpenAI Codex using GPT-5.6-Luna**, based on the author's statement (2026-12-01). The timeline attributes commit 3 (`1180047`) to Codex with the UI model label **"5.6 Terra Light"**, based on screenshots. These model labels are recorded as stated; the evidence does not establish that they refer to the same model.

**Confirmed by screenshot** (`evidence/agent.png`, `evidence/agent.md file make.png`): OpenAI Codex in the VS Code extension ("Codex" tab, "Work locally", model shown as "5.6 Terra Light") generated `AGENTS.md`. The prompt was a structured spec: title, 200–400 words, required sections, and tone. Codex worked for 56 seconds, produced a 354-word guide, reported `git diff --check` passed, and left an unrelated `package-lock.json` change untouched. The author reviewed the result.

**Recorded scope and verification:** Codex contributions include the initial scaffold and policy engine, console and gateway features, user/role management, rate limiting, tests, and security improvements (see the [timeline](implementation-timeline.md) and [major contributions](major-code-contributions.md)). Previous evidence notes report `npm.cmd test`, `npm.cmd run lint`, and `npm.cmd run build` for changes in that workflow; consolidated results are in [test evidence](../04-testing-and-debugging/test-evidence.md) and [verification results](../05-security-and-quality/verification-results.md).

**Evidence gaps:** Full Codex prompts and per-commit human review/corrections are not preserved for every contribution. The model used for the screenshot-confirmed `AGENTS.md` task is recorded using the screenshot's UI label and is not silently equated with GPT-5.6-Luna.

## Claude Code contributions

The [implementation timeline](implementation-timeline.md) attributes commit `19b24b5` and commit `d8ce68d` to **Claude Code (Claude Opus 5.5)**. It also attributes the evidence-pack restructuring to Claude Code (Claude Opus 5.5). The workflow and verification approach for those tasks is summarized above; the production Vercel redeploy remains pending in [debugging history](../04-testing-and-debugging/debugging-history.md).

## Human role (all workflows)

The author set the product direction, chose the features at each step (for example, "connect this with db with migrations", "cannot open /overview without login", "if client want make new account", "prepare this app to deploy to Vercel"), reviewed and committed every change, and ran the Vercel deploy.
