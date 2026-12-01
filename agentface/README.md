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

## Deploy to Vercel

1. **Import the repo** in Vercel and set **Root Directory** to `agentface` (the app is not at the repo root). The framework is detected as Next.js; leave the build command at its default. Vercel runs the `vercel-build` script (`prisma generate && prisma migrate deploy && next build`), so pending migrations are applied on every deploy.
2. **Use Supabase pooler URLs.** The direct host `db.<ref>.supabase.co` is IPv6-only and unreachable from Vercel. In Supabase → *Connect*, copy:
   - **Transaction pooler** (port `6543`) → `DATABASE_URL` (used by the app at runtime)
   - **Session pooler** (port `5432`) → `DIRECT_URL` (used by `prisma migrate deploy`)
3. **Set environment variables** (Production, and Preview if you use it):

   | Variable | Required | Notes |
   | --- | --- | --- |
   | `DATABASE_URL` | yes | Transaction pooler URL, add `?sslmode=require` |
   | `DIRECT_URL` | yes | Session pooler URL, add `?sslmode=require` |
   | `API_KEY_ENCRYPTION_KEY` | yes | 32 random bytes, base64. Reuse your existing value so stored keys stay copyable |
   | `APP_URL` | recommended | e.g. `https://agentfence.example.com`; falls back to the Vercel domain |
   | `DATABASE_POOL_MAX` | no | Connections per function instance (default 3 on Vercel) |

   Don't set `SEED_*` in production. Preview deployments share whichever database you point them at, and their builds run migrations too: give Preview a separate database, or leave its variables unset.
4. **Pick a function region** near your Supabase region (Project → Settings → Functions) to keep query latency low.
5. **Deploy**, then check `https://<your-domain>/api/health` returns `"database":"ok"` and create your first workspace at `/signup`.

Notes for production:
- Rate limiting is in-memory per function instance. On Vercel it reduces abuse but is not a global limit; use the Vercel Firewall or a shared store (e.g. Upstash Redis) for strict limits.
- Only run `npm run db:seed` against production if you want the demo org and its public demo agent key (`af_demo_…`). If you do, revoke that key afterwards.

## Implemented gateway API

`POST /api/v1/gateway/evaluate` and `POST /api/v1/gateway/execute` accept a bearer agent credential and JSON `{ toolId, arguments, idempotencyKey }`. Credentials, agent permissions, policies, requests, approvals and audit events are stored in PostgreSQL. The evaluator is pure TypeScript and defaults to deny; a matching deny always wins. See [documentation](docs/README.md).

## Console authentication

Dashboard users sign in with email + password (scrypt-hashed). Sessions are random tokens stored hashed in the `Session` table and sent as an httpOnly `af_session` cookie (7-day expiry). `proxy.ts` redirects requests without a session cookie away from the console routes (`/overview`, `/requests`, `/approvals`, `/audit`, `/agents`, `/policies`, `/api-access`); each page re-validates the session against the database. Console pages live in the `app/(console)` route group, which provides the shared sidebar layout.

## Roles

Console users are `ADMIN` or `CLIENT` (shown as *member*). Whoever creates a workspace becomes its admin, and a workspace always keeps at least one admin. The only difference between the roles is user management: everyone can see the user list at `/users`, but only admins can change it (add with a one-time temporary password, edit name/email, change role, reset password, remove). Members can do everything else — approve held requests, create/copy/revoke/delete API keys, rename the organization, and manage their own profile, password and sessions at `/settings`. Role checks are enforced in `server/users/service.ts` and the server actions, and administrative changes are written to the audit log.

Migration `20261130120000_promote_workspace_owners` promotes the earliest user of any organization that has no admin (earlier signups created owners as `CLIENT`). Run `npm run db:migrate` (or `db:deploy`) to apply it.

## Current scope

The console includes API-key issuance (with optional expiry and existing-agent targeting), copy, revocation and deletion; policy creation, enable/disable, deletion, and dry-run simulation; agent status and permission management; request argument inspection and decision filtering; audit filtering and metadata inspection; approval review and history; and admin user management. Production tool adapters and shared multi-instance rate limiting remain to be implemented before production use.
