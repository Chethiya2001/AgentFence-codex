# Architecture decisions

## System shape

One Next.js application backed by PostgreSQL through Prisma. Route handlers and server actions parse input and delegate to server modules in `server/`. The policy engine has no framework or database dependency.

```mermaid
flowchart LR
  Agent -->|Bearer API key| GW[Gateway route handlers]
  GW --> RL[Rate limiter]
  GW --> SVC[Gateway service]
  SVC --> PE[Pure policy engine]
  SVC --> DB[(PostgreSQL)]
  PE -->|ALLOW| AD[Private mock adapters]
  PE -->|REQUIRE_APPROVAL| AP[Approval record]
  PE -->|DENY| AU[Audit event]
  User -->|Session cookie| CON[Console pages + server actions]
  CON --> DB
```

## Decisions

| ID | Decision | Rationale | Where |
| --- | --- | --- | --- |
| AD1 | **Pure policy engine module** | Deterministic and unit-testable; can't run policy-supplied code | `server/policy-engine/index.ts` |
| AD2 | **Gateway split into pure core + DB service** | Core logic (classification, argument validation, decision flow) is tested without a database; the service handles persistence and transactions | `server/gateway/core.ts`, `contracts.ts`, `service.ts` |
| AD3 | **Arguments normalized and hashed** (sorted keys, undefined values removed, SHA-256) | Stable idempotency and approval binding regardless of JSON key order | `normalizeArguments` in gateway service |
| AD4 | **Idempotency enforced by a database unique constraint** `(agentId, idempotencyKey)`. When two identical requests race, the loser (Prisma error `P2002`) returns the winner's result | Correct under concurrency without application locks | `ToolRequest` model, gateway service |
| AD5 | **Own DB-backed sessions instead of an auth library**: random 32-byte token, SHA-256 hash stored in `Session`, raw token in an httpOnly cookie | Small surface; instant revocation (delete the row); no dependency on library compatibility with Next.js 16 | `server/auth/session.ts` |
| AD6 | **Two-layer route protection**: `proxy.ts` makes a quick redirect when the session cookie is missing; each console page re-validates the session against the database | `proxy` is for fast, optimistic checks only (per Next.js 16 guidance); the real authorization lives in the data-access layer | `proxy.ts`, `requireUser()` |
| AD7 | **Tenant scoping derived on the server** from the session or credential, never from client input | Prevents cross-tenant access through a forged `organizationId` | All `server/*/service.ts` |
| AD8 | **Session-dependent UI inside `<Suspense>`** | Required by Next.js `cacheComponents`: a static shell is prerendered and per-user content streams in | Console pages |
| AD9 | **Prisma 7 with a driver adapter (`@prisma/adapter-pg`)**; generated client in `server/database/generated` (git-ignored, generated on install) | Prisma 7 requires driver adapters and an explicit output path | `prisma/schema.prisma`, `prisma.config.ts` |
| AD10 | **Lazy Prisma client (Proxy)** | Builds and previews succeed without `DATABASE_URL`; one client per process | `server/database/client.ts` |
| AD11 | **Separate runtime and migration connections**: `DATABASE_URL` (Supabase transaction pooler) for the app, `DIRECT_URL` (session pooler or direct) for migrations | Serverless needs pooled connections; migrations need a session-capable connection. The direct Supabase host is IPv6-only and unreachable from Vercel | `prisma.config.ts`, `.env.example` |
| AD12 | **Migrations applied at deploy** (`vercel-build`: generate → `migrate deploy` → build) | The schema always matches the deployed code | `package.json` |
| AD13 | **Versioned SQL migrations committed to git** | Reviewable, reproducible schema history | `prisma/migrations/` |

## Data model (summary)

`Organization` 1─* `User`, `Agent`, `Policy`, `ToolRequest`, `AuditEvent` · `User` 1─* `Session` · `Agent` 1─* `AgentCredential`, `ToolRequest` · `ToolRequest` 1─0..1 `Approval`. Cascading deletes follow the organization. Details: [`docs/database/database-design.md`](../../docs/database/database-design.md).

| Migration | Purpose |
| --- | --- |
| `20261129112810_init` | Full initial schema: organizations, users, sessions, agents, credentials, policies, requests, approvals, audit events |
| `20261130120000_promote_workspace_owners` | Data fix: promotes the earliest user of any organization without an admin to `ADMIN`. Earlier signups had created owners as `CLIENT` |
| `20261130130000_credential_secret_ciphertext` | Adds the encrypted key column that supports copying a key again (P10) |
