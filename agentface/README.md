# AgentFence

AgentFence is a Next.js security gateway that ensures AI agents cannot invoke protected tools without authentication, deterministic authorization, and—where required—human approval.

## Run locally

Requires PostgreSQL. Put the connection string in `.env`:

```bash
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/postgres"
# optional, used by the seed
SEED_ADMIN_EMAIL="admin@agentfence.local"
SEED_ADMIN_PASSWORD="ChangeMe!2026"
# required to create API keys: 32 random bytes, base64. Agent keys are stored
# encrypted with it so they can be copied later. Losing or changing it makes
# existing keys unrevealable (they keep working for the gateway).
API_KEY_ENCRYPTION_KEY="<node -e \"console.log(require('crypto').randomBytes(32).toString('base64'))\">"
```

```bash
npm install          # also runs `prisma generate`
npm run db:migrate   # apply migrations (dev) — use `npm run db:deploy` in production
npm run db:seed      # demo org, admin user, demo agent + credential, policies
npm run dev
```

Open `/` for the product page, `/login` to sign in, `/overview` for the console (requires login), and `/api/health` for a health check. The seeded demo agent key (`af_demo_…`, shown in the console) is for local development only.

### Database scripts

| Script | Purpose |
| --- | --- |
| `npm run db:migrate` | Create/apply a migration from `prisma/schema.prisma` changes (`prisma migrate dev`) |
| `npm run db:deploy` | Apply committed migrations without prompting (`prisma migrate deploy`) |
| `npm run db:seed` | Run `prisma/seed.ts` (idempotent) |
| `npm run db:studio` | Open Prisma Studio |

Prisma 7 config is in `prisma.config.ts`; the generated client goes to `server/database/generated` (git-ignored).

```bash
npm test
npm run lint
npm run build
```

## Implemented gateway API

`POST /api/v1/gateway/evaluate` and `POST /api/v1/gateway/execute` accept a bearer agent credential and JSON `{ toolId, arguments, idempotencyKey }`. Credentials, agent permissions, policies, requests, approvals and audit events are stored in PostgreSQL. The evaluator is pure TypeScript and defaults to deny; a matching deny always wins. See [documentation](docs/README.md).

## Console authentication

Dashboard users sign in with email + password (scrypt-hashed). Sessions are random tokens stored hashed in the `Session` table and sent as an httpOnly `af_session` cookie (7-day expiry). `proxy.ts` redirects requests without a session cookie away from the console routes (`/overview`, `/requests`, `/approvals`, `/audit`, `/agents`, `/policies`, `/api-access`); each page re-validates the session against the database. Console pages live in the `app/(console)` route group, which provides the shared sidebar layout.

## Roles

Console users are `ADMIN` or `CLIENT` (shown as *member*). Whoever creates a workspace becomes its admin, and a workspace always keeps at least one admin. The only difference between the roles is user management: everyone can see the user list at `/users`, but only admins can change it (add with a one-time temporary password, edit name/email, change role, reset password, remove). Members can do everything else — approve held requests, create/copy/revoke/delete API keys, rename the organization, and manage their own profile, password and sessions at `/settings`. Role checks are enforced in `server/users/service.ts` and the server actions, and administrative changes are written to the audit log.

Migration `20261130120000_promote_workspace_owners` promotes the earliest user of any organization that has no admin (earlier signups created owners as `CLIENT`). Run `npm run db:migrate` (or `db:deploy`) to apply it.

## Current scope

The console includes API-key issuance (with optional expiry and existing-agent targeting), copy, revocation and deletion; policy creation, enable/disable, deletion, and dry-run simulation; agent status and permission management; request argument inspection and decision filtering; audit filtering and metadata inspection; approval review and history; and admin user management. Production tool adapters and shared multi-instance rate limiting remain to be implemented before production use.
