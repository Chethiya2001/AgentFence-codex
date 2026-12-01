# Implementation timeline

Source: `git log` on `main`. Times are the author's local time. The "Tool" column comes from recorded Claude Code sessions, the Codex screenshots, or the author's statement (2026-12-01) for the Codex commits (see [model-usage-register](../06-model-usage/model-usage-register.md)).

| # | Commit | Date / time | Message | Size | What it introduced | Tool |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `db11d8f` | 2026-11-29 16:37 | initial commit | 33 files, +8,105 | Next.js scaffold, landing page, guide, console overview mock-up, pure policy engine, in-memory gateway with demo key, first Prisma schema (no client or migrations), docs skeleton | OpenAI Codex (GPT-5.6-Luna) |
| 2 | `19b24b5` | 2026-11-29 17:08 | add auth | 36 files, +3,444 / −236 | Prisma 7 setup and **initial migration** applied to Supabase; seed script; gateway moved from memory to PostgreSQL (credentials, policies, requests, approvals, audit); session auth (scrypt, DB sessions, httpOnly cookie); `/login`; `proxy.ts` guard for `/overview`; data-driven overview; **`/signup`** creating a new workspace | Claude Code (Claude Opus 5.5) |
| 3 | `1180047` | 2026-11-30 08:44 | update | 2 files | `AGENTS.md` contributor guide, lockfile | OpenAI Codex (model shown as "5.6 Terra Light"), per screenshots |
| 4 | `25b76cd` | 2026-11-30 10:07 | add implemantations | 32 files, +431 / −98 | Console pages (agents, API access, approvals, audit, policies, requests); API-key issuance (`server/api-access`); approval service; gateway contracts; console sidebar; tests moved to TypeScript; first evidence notes | OpenAI Codex (GPT-5.6-Luna) |
| 5 | `8df4b65` | 2026-11-30 10:24 | update UI | 10 renames | Console pages moved into the `app/(console)` route group | OpenAI Codex (GPT-5.6-Luna) |
| 6 | `26ad2a5` | 2026-11-30 10:24 | update | 29 files, +1,653 / −370 | Shared console layout and UI component library (`components/ui.tsx`), redesigned pages | OpenAI Codex (GPT-5.6-Luna) |
| 7 | `7a5e778` | 2026-11-30 10:57 | add admin things | 27 files, +763 / −28 | User management (`server/users/service.ts`), roles, `/users`, `/settings`; migration `promote_workspace_owners` | OpenAI Codex (GPT-5.6-Luna) |
| 8 | `5203619` | 2026-11-30 10:59 | revoke key issues | 13 files, +294 / −61 | Key revoke/delete fixes; encrypted key storage for copy-again; migration `credential_secret_ciphertext` | OpenAI Codex (GPT-5.6-Luna) |
| 9 | `95bc121` | 2026-11-30 12:57 | make update admin/members | 19 files, +314 / −77 | Admin vs member permission rules | OpenAI Codex (GPT-5.6-Luna) |
| 10 | `5dfdbfa` | 2026-12-01 11:57 | fixed | 44 files, +2,817 / −290 | Rate limiting (`server/security/rate-limit.ts`); pure gateway and approval cores (`server/gateway/core.ts`, `server/approvals/core.ts`); expanded test suite (22 tests); health check with DB status; security headers | OpenAI Codex (GPT-5.6-Luna) |
| 11 | `d8ce68d` | 2026-12-01 12:09 | fixed | 13 files, +229 / −23 | **Vercel readiness**: build fix (removed `runtime` exports), lazy Prisma client, `DIRECT_URL` for migrations, `vercel-build` script, Node engine, site URL and Open Graph metadata, HSTS, `.env.example`, README deploy guide | Claude Code (Claude Opus 5.5) |
| — | (this pack) | 2026-12-01 | — | — | Evidence pack restructured into sections 01–07 | Claude Code (Claude Opus 5.5) |

## Milestones

1. **Working prototype in memory** (commit 1): policy engine and gateway contract demonstrated with a demo key.
2. **Persistent, authenticated product** (commit 2): real database, migrations, login, signup, protected console.
3. **Full console** (commits 4–9): keys, policies, agents, approvals, audit, users and roles.
4. **Hardening** (commit 10): rate limiting, pure cores and broad tests.
5. **Deployable** (commit 11): verified by a clean-install build with no environment variables.
6. **Production deploy**: first Vercel build failed with `P1001` (database unreachable); fix identified ([debugging-history](../04-testing-and-debugging/debugging-history.md), D1). **Pending:** confirm a successful deploy.
