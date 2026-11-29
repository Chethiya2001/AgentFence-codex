---
name: agentfence-testing-quality
description: Create or improve AgentFence unit, integration, API, security regression, frontend, and end-to-end tests; diagnose failures and verify competition readiness.
---

# AgentFence Testing and Quality

## Testing priorities
Test security invariants before cosmetic behavior. The highest-value test proves that a prohibited request never reaches a protected adapter.

## Backend test layers
- Unit: policy precedence, classification, risk factors, approval state transitions, request normalization.
- API: authentication, validation, status codes, response schemas, tenant scoping.
- Integration: gateway-to-policy-to-adapter lifecycle and persistence.
- Security regression: bypass, replay, forged identity, argument substitution, cross-tenant access, fail-open behavior.
- Migration: upgrade and downgrade on disposable databases.

## Required invariants
- Denied requests never execute.
- Requests with no matching allow are denied.
- Caller-supplied role and classification cannot grant privileges.
- Explicit deny overrides allow.
- Approval cannot be reused for changed arguments.
- Expired or rejected approvals never execute.
- Retried requests do not duplicate side effects.
- Tenant A cannot read or modify Tenant B resources.
- Gateway or policy evaluation failure fails closed for protected actions.
- Audit evidence exists for each decision and execution transition.

## Test data
Use deterministic fixtures and fictional data. Avoid real customer records, credentials, email addresses, or production systems. Keep security scenarios reproducible and independent of external LLM APIs.

## Frontend quality
Test loading, empty, error, unauthorized, and success states. Verify approve/reject actions reflect backend-confirmed state. Run TypeScript checks and production build.

## Workflow
1. Reproduce the failure.
2. Identify the violated invariant.
3. Add a focused regression test.
4. Fix the smallest responsible component.
5. Run targeted tests, then broader suites.
6. Report exact commands, pass/fail counts, and remaining gaps.

Never fabricate test results or coverage percentages.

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

Inspect `AGENTS.md`, test configuration, existing suites, contracts, and failure history before selecting scope. Use Vitest for domain/service behavior, React Testing Library for components, and Playwright for critical flows; add integration/security regression tests for Routes, tenant scope, policy, approvals, and adapters. For each meaningful run record command, environment, category, counts, exit code, output reference, failure/fix, and retest status in `evidence/04-testing/`. Use only: not tested, planned, executed, passed, failed, blocked, or manually reviewed. Never claim coverage without a real report.
