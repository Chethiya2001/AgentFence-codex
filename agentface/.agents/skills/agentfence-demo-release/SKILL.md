---
name: agentfence-demo-release
description: Prepare AgentFence competition demos, seed scenarios, reset scripts, documentation, local deployment, release checks, pitch narratives, and reproducible demonstrations.
---

# AgentFence Demo and Release

## Demo objective
Show that AgentFence independently controls whether AI agent actions reach protected tools. The demo must be repeatable and truthful.

## Canonical scenarios
1. Public document read → ALLOW → document adapter executes.
2. Authorized read-only customer query → ALLOW → mock database adapter executes.
3. Confidential customer export to external email → DENY → email adapter is not invoked.
4. Sensitive action requiring review → REQUIRE_APPROVAL → authorized reviewer approves exact request → controlled execution.
5. Agent attempts ungranted tool access → DENY.

Use fictional data and a mock email outbox. Clearly label simulated integrations.

## Demo engineering
- Provide deterministic seed data and a reset command.
- Make scenario execution independent of an external LLM provider.
- Display request IDs, decision, matched policy, reason, and execution state.
- Include an adapter invocation counter or execution record to prove blocked actions did not run.
- Ensure approval is bound to the original request and arguments.
- Test the entire sequence from a clean database.
- Prepare a fallback recording and screenshots, but prefer a live demo.
- Do not use fabricated dashboard metrics.

## Release checklist
- Backend tests pass.
- Frontend type check and production build pass.
- Migrations apply from an empty database.
- `.env.example` contains placeholders only.
- No secrets are committed.
- The documented local Next.js setup starts reproducibly; Docker Compose may be provided as an optional convenience, not a deployment dependency.
- README setup commands are verified on the target OS.
- Demo reset and scenario scripts work.
- Known limitations and security boundaries are documented.

## Pitch structure
1. Problem: tool access is not the same as safe authorization.
2. Product: independent gateway for agent actions.
3. Proof: allow, deny, and human approval.
4. Evidence: matched policies and adapter execution records.
5. Vision: framework-independent enterprise governance across industries.

Do not claim production-grade protection, compliance certification, zero vulnerabilities, or tamper-proof audit unless independently substantiated.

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

Inspect `AGENTS.md`, setup/deployment docs, seeds, migration history, scenario tests, and limitations before release work. Document reproducible reset/setup, fictional scenario inputs, mock-email proof, decisions and adapter invocation evidence for allow/deny/approval cases. Record real commands, build/test/migration/deployment results, environment blockers, human validation, and known limitations in `evidence/06-release/`; never use fabricated metrics, screenshots, or claims. A documentation change alone never establishes demo or release readiness.
