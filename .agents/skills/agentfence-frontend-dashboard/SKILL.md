---
name: agentfence-frontend-dashboard
description: Build or improve the AgentFence Next.js App Router, React, and TypeScript security dashboard, including overview metrics, agent activity, policy management, approvals, request investigations, and audit views.
---

# AgentFence Frontend Dashboard

## Product experience
Build a credible enterprise security operations interface. Prioritize clarity, evidence, and operational usefulness over decorative visuals.

## Workflow
1. Inspect the existing frontend stack, routing, design tokens, component library, API client, and type definitions.
2. Reuse established components and patterns.
3. Define TypeScript types from the backend API contract; do not invent response fields.
4. Connect all displayed metrics and records to real API data.
5. Provide loading, empty, error, and permission-denied states.
6. Keep API access in a service/client layer, not scattered across components.
7. Use accessible labels, keyboard navigation, clear focus states, and responsive layouts.
8. Confirm actions through backend responses; never optimistically claim an approval or policy update succeeded before confirmation.

## Core screens
- Overview: request totals, allowed/blocked/pending counts, recent activity.
- Agents and tools: registration status and permissions.
- Policies: enabled state, priority, effect, version, and safe editing.
- Request investigation: identity, tool, operation, classification, decision, matched policies, reason, execution status.
- Approvals: pending requests, requester, exact action summary, expiry, approve/reject.
- Audit: searchable, filterable event history.

## Visual language
Use restrained neutral surfaces and typography. Use green for allowed, red for blocked, amber for approval, and neutral for unknown/pending. Do not rely on color alone; include text labels and icons with accessible names. Avoid fake charts, fabricated statistics, decorative controls, and nonfunctional buttons.

## Security
- Treat all API data as untrusted display content.
- Do not store agent secrets or access tokens in local storage.
- Do not expose privileged controls to unauthorized roles.
- Do not place secrets in Next.js NEXT_PUBLIC_ environment variables.
- Frontend role checks are UX only; backend authorization remains authoritative.

## Completion
Run type checking, linting, and production build. Test key flows against the real backend or documented mocks. Report any unimplemented controls clearly.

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

Inspect `AGENTS.md`, routes, design system, API contracts, auth model, and component tests before work. Document data provenance and UI decisions; never invent metrics, controls, or response fields. Test responsive, keyboard/accessibility, loading, empty, error, unauthorized, and backend-confirmed action states using real services or documented mocks. Record actual type/lint/build/test results and limitations in `evidence/`; frontend checks are UX only and cannot substitute for server authorization.
