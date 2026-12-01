# Major code contributions

The most important modules, what each one guarantees, and where it is tested.

| Area | Files | What it guarantees | Tests | Added in |
| --- | --- | --- | --- | --- |
| Policy engine | `server/policy-engine/index.ts` | Deterministic decision; default deny; DENY > REQUIRE_APPROVAL > ALLOW; disabled policies never match; incomplete identity fails closed | `policy-engine.test.ts` (6 of 8) | `db11d8f` |
| Gateway core | `server/gateway/core.ts`, `contracts.ts` | Per-tool argument validation (Zod); conservative classification (unknown documents are treated as confidential); canonical argument hashing | `gateway-service.test.ts`; canonical hashing in `policy-engine.test.ts` | `25b76cd`, `5dfdbfa` |
| Gateway service | `server/gateway/service.ts`, `app/api/v1/gateway/*` | Authenticates the key (hash lookup, revoked/expired/inactive rejected); persists request + decision + audit in one transaction; idempotency via unique constraint (`409` on mismatch); single execution; approval re-check at execution | `gateway-service.test.ts` (6) | `19b24b5`, later commits |
| Approvals | `server/approvals/core.ts`, `service.ts`, `app/(console)/approvals` | Tenant-scoped decisions; expiry; one decision only; rejection sets the request to DENIED and is audited | `approvals-service.test.ts` (4) | `25b76cd`, `5dfdbfa` |
| Database layer | `prisma/schema.prisma`, `prisma/migrations/*`, `prisma.config.ts`, `server/database/client.ts`, `prisma/seed.ts` | Versioned schema; lazy pooled client; idempotent seed | `migrate status`: 3 migrations, up to date | `19b24b5`, `d8ce68d` |
| Console auth | `server/auth/password.ts`, `session.ts`, `app/login/*`, `app/signup/*`, `proxy.ts` | scrypt hashing; hashed session tokens; httpOnly cookie; open-redirect guard; timing equalization for unknown emails; console routes require a valid DB session | `security-primitives.test.ts` (password); manual HTTP checks ([test-evidence](../04-testing-and-debugging/test-evidence.md)) | `19b24b5` |
| API keys | `server/api-access/keys.ts`, `secret.ts`, `app/(console)/api-access` | `af_live_` + 32 random bytes; SHA-256 for lookup; AES-256-GCM copy-again; reveal/revoke/delete audited | `policy-engine.test.ts` (key format + hashing), `security-primitives.test.ts` (encryption) | `25b76cd`, `5203619` |
| Users & roles | `server/users/service.ts`, `app/(console)/users`, `settings` | Admin-only user management; at least one admin per workspace; admin actions audited | None automated (known gap, see [test-evidence](../04-testing-and-debugging/test-evidence.md)) | `7a5e778`, `95bc121` |
| Rate limiting | `server/security/rate-limit.ts` | Fixed-window limits on login, signup and gateway calls; `429` with `Retry-After` | `security-primitives.test.ts` (1) | `5dfdbfa` |
| Health | `server/health.ts`, `app/api/health/route.ts` | `200` with `database: ok`, or `503` when the database is down | `security-primitives.test.ts` (1) | `5dfdbfa` |
| Deployment | `package.json` (`vercel-build`, `engines`), `next.config.ts` (security headers), `server/site-url.ts`, `.env.example`, `README.md` | Builds without secrets; migrations at deploy; correct public URLs | Clean-install build simulation | `d8ce68d` |

## Representative excerpt: decision precedence

```ts
// server/policy-engine/index.ts
if (matches.some((p) => p.effect === "DENY")) return { decision: "DENY", ... };
if (matches.some((p) => p.effect === "REQUIRE_APPROVAL")) return { decision: "REQUIRE_APPROVAL", ... };
if (matches.some((p) => p.effect === "ALLOW")) return { decision: "ALLOW", ... };
return { decision: "DENY", reason: "No matching allow policy exists (default deny).", ... };
```
