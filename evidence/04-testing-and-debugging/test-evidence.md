# Test evidence

## Automated test suite

Run with `npm test` (`tsx --test tests/**/*.test.ts`, Node's built-in test runner).

**Latest result (2026-12-01): 22 tests, 22 passed, 0 failed.**

| File | # | Tests |
| --- | --- | --- |
| `policy-engine.test.ts` | 8 | defaults to deny without an allow policy · deny deterministically overrides allow regardless of priority · approval overrides allow when no deny matches · disabled policies never match · mismatched tool, classification, destination, or requiredPermission do not match · missing or incomplete trusted identity fails closed · canonical argument hashes ignore object key order and undefined properties · API keys are high-entropy prefixed values and are hashed before storage |
| `gateway-service.test.ts` | 6 | authentication rejects missing, invalid, revoked, expired, and inactive credentials with 401 and 0 adapter calls · per-tool argument validation rejects malformed tool payloads with 400 and 0 adapter calls · conservative classification blocks unknown documents and confidential external emails · allow executes once, idempotent replay returns already_executed, and key mismatch returns 409 · approval lifecycle enforces pending (202), rejected (403), expired (403), digest mismatch (409), and single execution · TOCTOU: revoking permission or adding a DENY policy after approval blocks execution with 403 |
| `approvals-service.test.ts` | 4 | cross-tenant reviewer cannot approve or reject another organization's approval · expired approval cannot be decided · approving transitions once and prevents duplicate decisions · rejecting updates ToolRequest status to DENIED and records audit event |
| `security-primitives.test.ts` | 4 | password hashing verifies matching passwords and rejects invalid ones · API secret encryption round-trips, masks, and rejects tampering or missing key · rate limiter blocks after max requests and recovers after window · health check returns 200 when database responds and 503 when unavailable |

The gateway and approval tests run the pure cores against in-memory fakes and count adapter calls, so "0 adapter calls" and "single execution" are asserted, not assumed.

### History of the suite

| Date | Result | Note |
| --- | --- | --- |
| 2026-11-29 | 3/3 | Original `.mjs` policy-contract tests |
| 2026-11-30 | 5/5, then 6/6 | Tests moved to TypeScript; API-key test added (previous evidence notes) |
| 2026-12-01 | 22/22 | Gateway, approval and security-primitive suites added (`5dfdbfa`) |

## Manual / integration checks against the live system

Run by Claude Code against a production build (`next start`) connected to the Supabase database.

| Date | Check | Expected | Observed |
| --- | --- | --- | --- |
| 11-29 | `prisma migrate dev --name init` | Migration created and applied | Applied `20261129112810_init` |
| 11-29 | `GET /overview` with no cookie | 307 to `/login?next=/overview` | 307 `→ /login?next=%2Foverview` ✔ |
| 11-29 | `GET /overview` with a forged cookie | Redirect to login (DB check fails) | Streamed redirect to `/login?next=%2Foverview` ✔ |
| 11-29 | `execute` read_internal_document ×2, same idempotency key | ALLOW + EXECUTED; same requestId on replay | Same requestId both times ✔ |
| 11-29 | `evaluate` send_external_email | DENY (deny-confidential-external wins over approval) | DENY, both policies listed ✔ |
| 11-29 | Gateway with an invalid bearer key | 401 | `agent_authentication_failed` ✔ |
| 11-29 | Password check for the seeded admin (right / wrong) | true / false | true / false ✔ |
| 11-29 | `/overview` with a real DB session | Live counts and recent decisions | 200; "2 requests today, 1 blocked"; org name shown ✔ |
| 11-29 | Signup: weak password / mismatched passwords | Field errors, no cookie | "At least 8 characters. At least one number." / "Passwords do not match." ✔ |
| 11-29 | Signup: valid | 303 to `/overview`, session cookie, new org shown | 303, cookie set, "GLOBEX" org with no other tenant's data ✔ |
| 11-29 | Signup: duplicate email (including different letter case) | Error | "An account with this email already exists." ✔ |
| 12-01 | `GET /api/health` | `database: ok` | `{"status":"ok","database":"ok"}` ✔ |
| 12-01 | Response headers | nosniff, DENY framing, HSTS | All present ✔ |
| 12-01 | Open Graph / Twitter meta on `/` | Present | `og:title`, `og:description`, `og:url`, `og:type`, `twitter:card` ✔ |
| 12-01 | Clean `npm ci` + `next build` with **no `.env`** (Vercel simulation) | Build succeeds | Succeeded after fixes D2 and D3 ([debugging-history](debugging-history.md)) ✔ |
| 12-01 | `prisma migrate status` | Up to date | 3 migrations, "Database schema is up to date!" ✔ |

Test data created during these checks (the test signup organization) was deleted afterwards. Gateway test requests remain as demo rows in the Acme organization.

## Known gaps

- **Login form not driven end to end in a browser by an AI agent.** No browser automation was available. The login logic and session path were verified separately; the author should confirm in a browser. [AUTHOR TO CONFIRM]
- **No automated tests for user and role management** (`server/users/service.ts`).
- **No live-database integration test** of concurrent idempotency or approval races. The unit tests use fakes; the database unique constraint is the real guarantee.
- **No end-to-end UI tests** (Playwright or similar).
