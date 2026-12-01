---
name: agentfence-architecture
description: Design or change AgentFence system architecture, module boundaries, request lifecycle, service contracts, threat boundaries, or cross-cutting technical decisions. Use when planning features that span multiple backend or frontend modules.
---

# AgentFence Architecture

## Product invariant
AgentFence is an independent enforcement gateway between AI agents and protected tools. An agent must not be able to invoke a protected adapter except through the gateway. Authorization is deterministic and external to the agent or LLM.

## Working method
1. Inspect the existing repository, `AGENTS.md`, dependency manifests, tests, and current architecture before proposing changes.
2. Preserve the existing stack and conventions unless a concrete issue justifies a change.
3. Prefer a modular monolith with explicit interfaces over premature microservices.
4. Keep authentication, identity resolution, classification, policy evaluation, risk calculation, approval, execution, and audit as distinct responsibilities.
5. Define request/response contracts before implementing cross-module changes.
6. Trace the full lifecycle: authenticate → normalize → classify using trusted evidence → authorize → approval if required → execute exact authorized arguments → audit.
7. Identify failure behavior, data ownership, tenant boundaries, and idempotency for every new workflow.
8. Update architecture documentation and tests when boundaries or contracts change.

## Non-negotiable invariants
- The LLM never grants itself permission and cannot override a policy decision.
- Deny by default when no applicable authorization exists.
- Explicit deny takes precedence over allow.
- Approval applies only to the exact request and arguments reviewed.
- The executor receives the same immutable/normalized arguments that were evaluated.
- Protected tools are not directly reachable by the agent.
- Tenant scoping is enforced server-side, not only in the UI.
- Never log credentials, secrets, or unnecessary sensitive payloads.
- Demo tools use fictional data and cannot send real email or modify real customer systems.

## Design decisions
- Prefer typed schemas and explicit enums over loosely structured dictionaries at module boundaries.
- Keep policy evaluation pure and deterministic where possible.
- Use adapters for external frameworks and tools.
- Keep provider-specific LLM code behind an optional interface.
- Avoid adding Kafka, Kubernetes, Redis, or distributed services unless measured requirements justify them.

## Completion criteria
- Architecture and affected interfaces are documented.
- Relevant unit and integration tests pass.
- Security invariants have explicit tests.
- New dependencies and operational costs are justified.
- The implementation does not claim compliance or production security without evidence.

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

Before significant architecture work, inspect `AGENTS.md`, current architecture/security/API documentation, affected contracts, and relevant tests; record a plan and expected verification. Afterward, update the ADR/architecture documentation and a meaningful `evidence/` entry with actual files, decisions, commands/results, review, and residual risks. Record model and reasoning settings only if captured from the interface. Completion requires documented module ownership, tenant/trust boundaries, failure behavior, justified dependencies, and actual relevant validation (or an explicit untested/blocker status).
