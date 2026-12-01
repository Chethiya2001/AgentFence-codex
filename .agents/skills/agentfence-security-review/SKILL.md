---
name: agentfence-security-review
description: Perform a focused security review or implement security hardening for AgentFence authentication, authorization, tool execution, approvals, tenant isolation, secrets, prompt injection boundaries, or audit integrity.
---

# AgentFence Security Review

## Review scope
Treat AgentFence as a security enforcement boundary. Review the actual code paths, not just documentation or UI claims.

## Threats to examine
- Forged agent identity or privilege escalation.
- Direct tool access that bypasses the gateway.
- Caller-controlled tenant IDs, roles, classification, or risk values.
- Policy precedence errors and fail-open behavior.
- Time-of-check/time-of-use changes between evaluation and execution.
- Approval replay, expiry bypass, self-approval, or argument substitution.
- Duplicate side effects after retries.
- Cross-tenant data access.
- Prompt injection through tool output or external documents.
- Secret leakage in logs, errors, audit events, or frontend bundles.
- Unsafe file paths, SQL construction, command execution, and SSRF.
- Audit event modification or deletion by ordinary application users.
- Gateway/database failure resulting in unintended execution.

## Review procedure
1. Map entry points, trust boundaries, credentials, protected adapters, and persistence.
2. Trace an untrusted request to the final side effect.
3. Verify identity and tenant are derived from trusted authentication.
4. Verify all protected execution passes through authorization.
5. Verify the executed arguments are exactly those approved.
6. Verify denial and infrastructure failure do not execute the tool.
7. Verify approval is bound to request identity, argument digest, policy context, reviewer, and expiry.
8. Verify sensitive values are minimized/redacted in logs.
9. Add a regression test for each confirmed finding.
10. Report severity, evidence, exploit preconditions, impact, and remediation.

## Safe testing
Use only local test fixtures, fictional records, and sandbox adapters. Do not send real emails, access real customer databases, probe external systems, or run destructive commands without explicit authorization.

## Reporting
Distinguish confirmed vulnerabilities from design risks and recommendations. Never claim a system is secure, compliant, or tamper-proof based only on a code review. Prioritize exploitable bypasses and fail-open paths.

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

Inspect `AGENTS.md`, threat model, entry points, identity/policy/approval/adapter paths, logs, dependencies, and tests before review. Document scope, attack paths, findings, severity rationale, server-side mitigation, test evidence, reviewer decision, and residual risk in `docs/security/` and `evidence/05-security/`. Run security regression tests where available and record only actual results. Completion never means fully secure or production-ready merely because a review occurred.
