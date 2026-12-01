# Repository Guidelines

## Project Structure & Module Organization

This is a Next.js App Router application for the AgentFence security gateway. Route pages, route handlers, server actions, and global styles live in `app/`; API endpoints are under `app/api/`. Shared UI belongs in `components/`. Keep domain and infrastructure logic in `server/` (for example, `server/policy-engine/`, `server/auth/`, and `server/database/`) rather than inside page components. Prisma schema, migrations, and seed data are in `prisma/`. Put tests in `tests/` and longer technical references in `docs/`.

## Build, Test, and Development Commands

- `npm run dev` starts the local Next.js development server.
- `npm run lint` runs ESLint with the Next.js and TypeScript configurations.
- `npm test` executes the Node test suite (`tsx --test tests/**/*.test.ts`).
- `npm run build` generates the Prisma client and creates a production build; run it before opening a PR.
- `npm run db:migrate` creates and applies local Prisma migrations; use `npm run db:deploy` for committed migrations in deployment environments.
- `npm run db:seed` creates the idempotent local demo data.

Local development requires PostgreSQL and a `DATABASE_URL` in `.env`. Never commit `.env` or production credentials.

## Coding Style & Naming Conventions

Use TypeScript for application and server code, with strict typing enabled. Follow the existing two-space indentation, double quotes, and semicolon style. Name React components in `PascalCase`; use lowercase, hyphenated route and component filenames such as `login-form.tsx`. Keep server-only behavior in `server/` or route handlers, validate untrusted API input with Zod, and preserve fail-closed authorization behavior.

## Testing Guidelines

Add focused tests for each policy or security-sensitive behavior. Use descriptive Node test names such as `"deny deterministically overrides allow"`. Test default-deny paths, identity failures, and precedence whenever policy logic changes. Run `npm test`, `npm run lint`, and `npm run build` before submitting changes.

## Commit & Pull Request Guidelines

History is currently concise and imperative (for example, `add auth`); use similarly short, present-tense subjects such as `add policy simulation`. Keep commits scoped. Pull requests should explain the security or product impact, list validation performed, link relevant issues, and include screenshots for dashboard changes. Call out schema migrations, environment variables, and any change affecting authorization or audit data.
