# Debugging history

Real problems found during development: symptom, root cause, fix and how the fix was verified. D1–D6 come from the recorded Claude Code session; D7–D10 are carried forward from the 2026-11-30 evidence notes and the commit history.

## D1: Vercel build fails with `P1001: Can't reach database server` (2026-12-01)

- **Symptom:** `npm run vercel-build` exited with 1 at `prisma migrate deploy`: ``Can't reach database server at `db.altofhgcjsdwzessxtdm.supabase.co:5432` ``.
- **Root cause:** The Vercel environment variables used Supabase's **direct** host, which is IPv6-only. Vercel build and runtime servers connect over IPv4. It worked locally because the developer's network supports IPv6.
- **Fix:** Use Supabase pooler URLs: transaction pooler (port 6543) for `DATABASE_URL`, session pooler (port 5432, user `postgres.<ref>`) for `DIRECT_URL`. This was anticipated in the README before the deploy; the code already separates the two URLs (AD11).
- **Status:** Configuration fix identified. **Pending:** confirm the redeploy succeeds and `/api/health` returns `database: ok` on the Vercel domain. [AUTHOR TO CONFIRM]

## D2: Production build rejected `export const runtime` (2026-12-01)

- **Symptom:** `next build` failed: `Route segment config "runtime" is not compatible with nextConfig.cacheComponents` in `/api/health` and both gateway routes.
- **Root cause:** These lines were added in an earlier commit. Next.js 16 with `cacheComponents` forbids route-level `runtime` config. The build was broken locally too, but this went unnoticed until the clean build.
- **Fix:** Removed the three exports; Node.js is already the default runtime.
- **Verified:** Clean build passes; gateway and health endpoints respond.

## D3: Build failed without `DATABASE_URL` (2026-12-01)

- **Symptom:** In the no-`.env` simulation: `Failed to collect configuration for /api/health … DATABASE_URL is not set.`
- **Root cause:** The Prisma client was created when the module was imported, and Next.js imports route modules during the build to collect page data.
- **Fix:** Lazy client behind a `Proxy`, created on first property access (`server/database/client.ts`). `prisma.config.ts` also tolerates a missing URL, so `prisma generate` (run on install) works without secrets.
- **Verified:** Clean build passes with no environment variables; the real app still serves DB-backed pages.

## D4: Prisma 7 setup differences (2026-11-29)

- **Symptom/risk:** The schema used Prisma 6 conventions (`url = env(...)` in the datasource block, `prisma-client-js`). An unsaved `prisma@8.0.0-rc` was found in `node_modules`.
- **Fix:** Pinned the stable Prisma 7.10.1. Moved the URL into `prisma.config.ts`, loaded `.env` explicitly (`process.loadEnvFile`), used the `prisma-client` generator with an output path and `@prisma/adapter-pg`.
- **Verified:** `prisma validate`, `generate`, `migrate dev` all succeeded against Supabase.

## D5: Gateway imported `zod` without declaring it (2026-11-29)

- **Symptom:** `server/gateway/service.ts` imported `zod`, but it wasn't in `package.json`. It only resolved because another package had installed it as a dependency.
- **Fix:** Added `zod@4.6.7` as a direct dependency.

## D6: Testing a server action over raw HTTP (2026-11-29, test tooling)

- **Symptom:** Posting to the login server action with `curl` returned validation errors or a server `TypeError`.
- **Root cause:** The test request was built wrong: it didn't match the React 19 server-action argument encoding (missing `prevState`, wrong field prefix). The application code was not at fault.
- **Resolution:** Signup was tested through its server-rendered form, the way a browser without JavaScript submits it. The login path was verified by checking the password against the seeded user and then using a real DB session. Recorded as a known gap in [test-evidence](test-evidence.md).

## D7: Approved requests were not executable (2026-11-30)

- **Found in:** manual gateway security review (previous evidence note).
- **Fix:** Execution path now accepts an unexpired, reviewer-approved request whose argument hash matches.
- **Verified:** Covered today by the "approval lifecycle …" gateway test.

## D8: Repeated execution could call the adapter more than once (2026-11-30)

- **Fix:** The request status is claimed atomically before the adapter runs; a replay returns `already_executed`.
- **Verified:** "allow executes once, idempotent replay returns already_executed …" test.

## D9: Approval selection type error broke the build (2026-11-30)

- **Fix:** Corrected the Prisma selection type; the build passed afterwards (previous evidence note).

## D10: Workspace creators were saved as `CLIENT` (2026-11-30)

- **Root cause:** The first signup implementation (`19b24b5`) gave new users the default `CLIENT` role, so new workspaces had no admin.
- **Fix:** Signup now creates the owner as `ADMIN`. Migration `20261130120000_promote_workspace_owners` repairs existing data.

## Pre-existing lint error (resolved)

`components/theme-toggle.tsx` called `setState` directly inside an effect (`react-hooks/set-state-in-effect`). It was flagged on 2026-11-29 and resolved by 2026-12-01 (`eslint .` passes).
