# Verification results

## Quality gates (2026-12-01, `main` at `d8ce68d` + evidence pack)

| Gate | Command | Result |
| --- | --- | --- |
| Unit tests | `npm test` | ✔ 22 passed, 0 failed |
| Type check | `npx tsc --noEmit` | ✔ No errors |
| Lint | `npx eslint .` | ✔ No problems |
| Production build | `npm run build` | ✔ 19 routes generated (static, partial prerender and dynamic) |
| Clean install + build, no secrets | `npm ci` then `next build` in an isolated copy with no `.env`, `VERCEL=1` | ✔ After fixes D2 and D3 |
| Migrations | `npx prisma migrate status` | ✔ 3 migrations, schema up to date |
| Dependency audit | `npm audit` | ⚠ 3 high, in the build-time Prisma CLI only (see [security-decisions](security-decisions.md)) |

## Security review log

| Date | Type | Scope | Findings | Outcome |
| --- | --- | --- | --- | --- |
| 2026-11-30 | Manual review | Gateway: policy evaluation, argument hashing, approval review, duplicate execution | (1) Approved requests weren't executable. (2) Repeat execution could call the adapter twice | Both fixed (D7, D8) and now covered by tests |
| 2026-11-30 | Design review | Client API access | Keys only inside the server-derived org; random generation; hashed storage; audited issuance and revocation. Noted: no rate limiting yet | Rate limiting added in `5dfdbfa` |
| 2026-11-29 | Implementation checks (Claude Code) | Console auth | Open-redirect guard, timing equalization, forged-cookie redirect, tenant isolation of a new workspace | ✔ Verified over HTTP (see [test-evidence](../04-testing-and-debugging/test-evidence.md)) |
| 2026-12-01 | Deployment review (Claude Code) | Vercel readiness | Broken build (`runtime` export), DB needed at build, IPv6-only DB host, missing HSTS, localhost in metadata and docs | All fixed except the DB host, which needs a Vercel environment change (D1) |

## Residual risks carried from the 2026-11-30 notes

- Routes were build-verified but not browser-tested against a populated database. Partly addressed since: the console overview was checked over HTTP with a real session.
- Approval and execution transitions are unit-tested with fakes; no live-PostgreSQL concurrency test exists.
- Mock adapters are deterministic and don't show recovery from external side effects. Creating a key must not be presented as access to real email or customer systems.
