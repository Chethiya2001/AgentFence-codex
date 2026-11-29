---
name: agentfence-nextjs-fullstack
description: Build or modify AgentFence's Next.js App Router full-stack application, Route Handlers, TypeScript/Zod contracts, server-side services, authentication, error handling, or API contracts.
---

# AgentFence Next.js Full-Stack Application

## Workflow
1. Inspect the existing Next.js App Router layout, Node.js/npm versions, package scripts, TypeScript configuration, formatting rules, and tests.
2. Follow existing conventions; do not restructure unrelated modules.
3. Define or update shared TypeScript contracts and Zod request/response schemas before implementing Route Handlers.
4. Keep route handlers thin: authentication and validation at the API boundary, business logic in services, persistence in repositories.
5. Use explicit service boundaries and composition for database access, authenticated identities, and service dependencies; do not hide domain behavior inside Route Handlers.
6. Use async APIs for I/O-bound work; avoid blocking the Node.js event loop. Keep CPU-heavy work bounded or move it to an explicitly justified worker.
7. Return consistent error shapes and appropriate HTTP status codes.
8. Add OpenAPI descriptions and examples for public endpoints.
9. Test success, validation errors, authorization failures, and dependency failures.

## Security requirements
- Authenticate agents using server-verified credentials; store only credential hashes.
- Resolve organization, roles, and permissions from trusted server-side records.
- Enforce tenant scope in every repository/service query.
- Never accept caller-provided identity or role as authoritative.
- Redact secrets and sensitive payloads from logs.
- Apply request-size limits and strict input validation.
- Do not expose stack traces or internal exception details to clients.
- Do not provide direct routes to protected tool adapters that bypass gateway authorization.

## Gateway execution requirements
The execution endpoint must authenticate, normalize, classify using trusted metadata, evaluate policy, persist decision evidence, then either block, create approval, or execute. Execute only the exact request that was evaluated. Use idempotency to prevent duplicate side effects.

## Quality gates
Run targeted Vitest tests, the full test suite when feasible, ESLint, TypeScript checks, Next.js production build, and Prisma migration checks for schema changes. Report commands run and any failures honestly.

## AgentFence application platform constraints

The approved application stack is a single **Next.js App Router + React + TypeScript** application on **Node.js 22+**, using Next.js Route Handlers for HTTP APIs, **Zod** for runtime validation, **Prisma ORM + Prisma Migrate** for PostgreSQL access, and **Supabase PostgreSQL** as the initial hosted database. Use **Tailwind CSS + shadcn/ui** for the dashboard, **Vitest + React Testing Library + Playwright** for tests, and npm for package management.

- Do not introduce a separate NestJS, FastAPI, Flask, or Vite application. Do not move domain logic into a second backend service.
- Keep the policy engine and core domain services in pure TypeScript modules, independent of React, Next.js request objects, Prisma clients, and LLM providers wherever practical.
- Route Handlers are transport adapters: authenticate, validate, call application services, and serialize safe responses. They must not contain duplicated business rules.
- Server Components are the default. Add Client Components only for actual interactive behavior. Keep privileged modules, database clients, and secrets server-only; never expose them through `NEXT_PUBLIC_` variables or client bundles.
- Use Node.js runtime for routes that depend on Prisma or Node-specific libraries; do not assume Edge Runtime compatibility.
- Use Prisma for schema and migrations. Select and document the correct Supabase connection mode for runtime versus migrations. Apply explicit tenant scoping in server-side queries; database row-level security is defense-in-depth, not a substitute for backend scoping.
- Vercel is the initial hosting target and Supabase Free the initial database target, subject to current plan limits and terms. Do not rely on persistent local filesystem writes, long-running processes, or always-on workers in serverless hosting.
- Do not add Redis, Kafka, Kubernetes, microservices, or a separate worker service without a measured requirement and an explicit architecture decision.
- Preserve all AgentFence security invariants: deterministic deny-by-default authorization; explicit DENY precedence; server-derived identity and tenant; exact immutable arguments from evaluation through execution; approval binding and expiry; idempotency; fail-closed protected actions; and safe mock-only demo side effects.

If the repository contains legacy stack references, update them only where they conflict with this approved architecture. Do not silently preserve conflicting Python/FastAPI, NestJS, Vite, SQLAlchemy, or Alembic instructions as active implementation guidance.

## Evidence, documentation, and completion

Before significant work inspect `AGENTS.md`, routes, services, contracts, auth, schema, tests, and affected docs. Document Route Handler contracts, server/client boundaries, and behavior changes. Test validation, authentication, errors, and service integration as applicable; record actual commands/results, changed files, review, corrections, and risks in `evidence/`. Complete only when Route Handlers remain transport adapters, privileged code is server-only, tenant scope is server-derived, and unrun checks are clearly stated.
