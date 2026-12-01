---
name: agentfence-database-modeling
description: Design or modify AgentFence PostgreSQL models, Prisma models, Prisma Migrate migrations, indexes, tenant relationships, audit persistence, or data retention.
---

# AgentFence Database Modeling

## Core entities
Typical entities include organizations, users, agents, tools, agent permissions, policies, policy versions, tool requests, policy evaluations, approvals, tool executions, and audit events. Follow the actual repository model rather than duplicating entities.

## Modeling rules
- Use UUID primary keys for externally referenced entities unless the existing project has a consistent alternative.
- Add organization ownership to tenant-scoped entities and enforce it in queries.
- Use foreign keys and explicit deletion behavior.
- Store policy conditions and event metadata as validated JSON where appropriate; keep frequently queried fields relational.
- Record policy version IDs with evaluations.
- Store credential hashes only, never raw agent keys.
- Store request argument snapshots carefully; redact or minimize sensitive values.
- Add created/updated timestamps and explicit lifecycle/status fields.
- Use database constraints for uniqueness and valid state where practical.
- Add indexes based on real query patterns: tenant + created time, status + created time, agent + created time, and request relationships.

## Migrations
1. Inspect current schema and migration history.
2. Generate a focused migration.
3. Review generated SQL and upgrade/downgrade behavior.
4. Avoid destructive changes without explicit approval and a migration plan.
5. Never rewrite already-applied migrations to change history.
6. Test migration on a disposable database and run the application test suite.

## Audit persistence
Application-level append-only behavior is useful but is not equivalent to cryptographic tamper resistance. Avoid update/delete paths for audit events. If integrity chaining is added, document its threat model and key management; do not overstate what it guarantees.

## Completion
Update model tests, migration tests, indexes, and schema documentation. Verify tenant-scoped queries and foreign-key behavior.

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

Inspect `AGENTS.md`, schema, migrations, production-like query paths, tests, and database docs before change. Document entity ownership, tenant scope, constraints, index rationale, migration risk, and rollback/recovery plan. Record generated migration review and actual disposable-database/test results when performed; do not claim them otherwise. Complete only after schema documentation, migration safety, tenant-isolation checks, and evidence status are current.
