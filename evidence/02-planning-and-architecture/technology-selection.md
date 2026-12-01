# Technology selection

| Area | Choice (version) | Why | Alternatives considered |
| --- | --- | --- | --- |
| Framework | **Next.js 16.4.6** (App Router, Turbopack, `cacheComponents`, `proxy.ts`) | UI, server actions and API routes in one deployable; first-class on Vercel | Separate API service plus SPA (more moving parts) |
| UI runtime | **React 19.3** (`useActionState`, server actions) | Forms that work without client-side API code | — |
| Language | **TypeScript 5** | Shared types from the database to the UI | — |
| Database | **PostgreSQL on Supabase** | Managed Postgres with connection pooling; arrays (`String[]`), JSON and enums used by the schema | SQLite (no pooling, weak concurrency) |
| ORM / migrations | **Prisma 7.10.1** + `@prisma/adapter-pg` + `pg` | Type-safe queries, versioned migrations, transactions | Drizzle (viable; Prisma chosen for its migration workflow) |
| Validation | **Zod 4.6** | Validates every gateway payload and form, per tool | Hand-written checks |
| Password hashing | **Node `crypto.scrypt`** (16-byte salt, 64-byte key, constant-time compare) | Memory-hard, built in, no native dependency | bcrypt (native build on Windows and Vercel) |
| Key encryption | **AES-256-GCM** (Node `crypto`) | Authenticated encryption; detects tampering | — |
| Styling | **Tailwind CSS 4.3** + custom CSS tokens, light/dark themes | Fast, consistent UI | — |
| Tests | **`node:test` via `tsx`** | No test framework dependency; runs TypeScript directly | Jest/Vitest (heavier) |
| Lint | **ESLint 9** + `eslint-config-next` (includes React Hooks rules) | Catches hook misuse | — |
| Hosting | **Vercel** | Native Next.js support, previews, environment management | Self-hosted Node |

## Constraints that shaped the choices

- **Next.js 16 breaking changes.** Middleware is renamed to `proxy`. `cacheComponents` rejects route-level `export const runtime` and requires session reads inside `<Suspense>`. The bundled docs in `node_modules/next/dist/docs/` were read before writing auth code (required by `AGENTS.md`).
- **Prisma 7 breaking changes.** The connection URL moves from the schema to `prisma.config.ts`; `.env` is no longer loaded automatically; a driver adapter and generator output path are required.
- **Serverless.** Many short-lived instances means small connection pools, a pooled database URL, and in-memory rate limits that are per instance only (a documented limitation).
- **Supabase networking.** The direct host is IPv6-only, so Vercel must use the pooler hosts (see [debugging-history](../04-testing-and-debugging/debugging-history.md), D1).
