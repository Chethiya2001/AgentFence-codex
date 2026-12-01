# Security decisions

## Threats considered

| Threat | Control | Where |
| --- | --- | --- |
| Agent uses a stolen or old key | Per-agent keys; SHA-256 lookup; revoked, expired and inactive-agent checks; `401` with no adapter call | `server/gateway/*`, `AgentCredential` |
| Agent calls a tool it shouldn't | Permission check plus deterministic policy; default deny; DENY always wins | `server/policy-engine` |
| Prompt-injected agent sends sensitive data out | `deny-confidential-external` default policy; content-based classification (pattern matches `confidential`, `ssn`, `api_key`, `af_live_`, …); unknown documents treated as CONFIDENTIAL | `server/gateway/core.ts` |
| Approval reused for a different action | Approval bound to the normalized argument hash; mismatch returns `409`; 15-minute expiry | `Approval.argumentHash` |
| Access changes after approval (acting on a stale check) | Permissions and policies re-evaluated at execution; a new DENY or a revoked permission blocks with `403` | Gateway execute path, tested |
| Duplicate side effects from retries or races | Idempotency key unique per agent; atomic status claim before the adapter; replay returns `already_executed` | `ToolRequest @@unique`, tested |
| Cross-tenant data access | Organization derived on the server from session or credential; every query filtered by `organizationId`; cross-tenant approval test | All services, `approvals-service.test.ts` |
| Password compromise | scrypt with a random salt; constant-time compare; no plaintext stored | `server/auth/password.ts` |
| User enumeration by response timing | Unknown emails are still checked against a dummy hash; one generic "Invalid email or password." message | `app/login/actions.ts` |
| Session theft or fixation | 32 random bytes per session; only the SHA-256 hash stored; httpOnly + SameSite=Lax cookie (+ Secure in production); 7-day expiry; logout deletes the row | `server/auth/session.ts` |
| Open redirect after login | `next` accepted only if it starts with `/` and not `//` | `safeNext()` |
| Unauthenticated console access | `proxy.ts` redirects when no cookie; every console page validates the session in the DB | AD6 |
| Brute force on login, signup and gateway | Fixed-window rate limits per IP (+ email for login); `429` with `Retry-After` | `server/security/rate-limit.ts` |
| Key leak from the database | Keys stored as a hash (auth) and AES-256-GCM ciphertext (copy-again) under `API_KEY_ENCRYPTION_KEY`, which is kept outside the DB; every reveal is audited | `server/api-access/secret.ts` |
| Clickjacking, MIME sniffing, downgrade | `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS (2 years, includeSubDomains, no preload) | `next.config.ts` |
| Privilege misuse inside a workspace | User management is admin-only; at least one admin per workspace; admin actions audited | `server/users/service.ts` |
| Secrets in the repo | `.env*` git-ignored (except `.env.example`); generated client git-ignored; AI sessions printed only DB hosts, with credentials masked | `.gitignore` |
| Tool code reachable directly | Adapters are private functions; no route exposes them; adapters are mocks only | Gateway service |

## Deliberate trade-offs

- **Copyable API keys (P10)** are weaker than show-once keys. Accepted for usability, with audit events and a key kept outside the database. Losing or rotating `API_KEY_ENCRYPTION_KEY` makes existing keys impossible to reveal, but they keep authenticating.
- **Members can change policies and approve requests.** Only user management is restricted to admins.
- **HSTS without `preload`**, to avoid locking a custom domain into the browser preload list before it is ready.

## Known residual risks

| Risk | Impact | Recommended next step |
| --- | --- | --- |
| Rate limits are in memory, per serverless instance | Not a global limit on Vercel | Shared store (e.g. Upstash Redis) or Vercel Firewall rules |
| Demo key `af_demo_…` is published in the docs | Anyone can use it if the demo org is seeded in production | Don't seed production, or revoke the key after seeding |
| `npm audit`: 3 high (`effect` ReDoS, via `prisma` → `@prisma/config`) | The Prisma CLI runs at build time only (`prisma` is a devDependency); not in the deployed app | Upgrade Prisma when a fixed version ships; don't use `audit fix --force` (it would downgrade to Prisma 6) |
| No CSRF token on server actions | Mitigated by Next.js server-action origin checks and SameSite=Lax cookies | Review if cross-site embedding is ever allowed |
| No MFA or SSO | Password-only console access | Add TOTP or SSO |
| Mock adapters only | Real adapters will need their own idempotency and outcome reconciliation | Design per adapter before connecting real systems |
