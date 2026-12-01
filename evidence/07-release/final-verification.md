# Release verification

## Status

**Release status: deployment responds but application health is unverified.** This report consolidates prior checks and the external probe recorded below.

The provided deployment URL responds, but Vercel Deployment Protection redirects unauthenticated requests. The app and its database health endpoint could not be reached without authorized Vercel access. The earlier recorded deployment issue was `P1001` caused by using Supabase's IPv6-only direct database host. The recommended variable split is documented in [architecture decisions](../02-planning-and-architecture/architecture-decisions.md#decisions); successful deployment/build and database health remain unconfirmed in [debugging history](../04-testing-and-debugging/debugging-history.md#d1-vercel-build-fails-with-p1001-cant-reach-database-server-2026-12-01).

## Deployment URL probe

Checked 2026-12-01 from this environment using `curl.exe`:

| Request | Observed result | What it establishes |
|---|---|---|
| `GET /` | `302` with “Protected by Vercel Authentication” | The deployment hostname responds; the application page was not reached |
| `GET /api/health` | `302` with “Protected by Vercel Authentication” | The endpoint was blocked before its database check could run |

The local Vercel CLI was not installed, and no authenticated Vercel access was available for that probe. After installing and authenticating the CLI, run [`scripts/verify-vercel-deployment.ps1`](../../scripts/verify-vercel-deployment.ps1) to check both endpoints using Vercel's supported protection-aware request command. Do not treat the redirects as proof that the app build or database connection succeeds.

## Recorded quality gates

Results below are transcribed from [verification results](../05-security-and-quality/verification-results.md) and [test evidence](../04-testing-and-debugging/test-evidence.md), dated 2026-12-01.

| Gate | Recorded result | Evidence |
|---|---|---|
| Unit tests | 22 passed, 0 failed | `npm test` |
| Type check | Passed | `npx tsc --noEmit` |
| Lint | Passed | `npx eslint .` |
| Production build | Passed; 19 routes generated | `npm run build` |
| Clean install/build without `.env` | Passed in an isolated Vercel-style simulation | `npm ci`, then `next build` with `VERCEL=1` |
| Prisma migrations | 3 migrations; schema reported up to date | `npx prisma migrate status` |
| Dependency audit | Warning: 3 high findings in the build-time Prisma CLI dependency tree | `npm audit`; details in [security decisions](../05-security-and-quality/security-decisions.md) |

These are historical recorded results, not a claim that the current worktree or a Vercel deployment was re-verified.

## Remaining release checks

- [ ] With authorized Vercel access, confirm the deployment's build and migration step succeeds.
- [ ] With authorized access, confirm the deployed `/api/health` endpoint reports `database: ok`.
- [ ] Run and record the demo from a clean database/seed state, including decision and adapter-execution evidence.
- [ ] Record the deployment URL, date, commit, environment, and observed results.

**Owner confirmation required:** deployment and demo results cannot be established from repository files alone.

