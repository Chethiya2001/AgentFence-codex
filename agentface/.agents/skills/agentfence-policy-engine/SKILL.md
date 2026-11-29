---
name: agentfence-policy-engine
description: Implement, review, or debug AgentFence authorization policies, policy precedence, data classification, risk scoring, decision explanations, and policy simulation.
---

# AgentFence Policy Engine

## Purpose
Implement a deterministic authorization engine that decides whether a normalized agent tool request is ALLOW, DENY, or REQUIRE_APPROVAL. The engine is the security decision point; an LLM is never an authorization authority.

## Evaluation contract
1. Receive a validated request plus server-resolved agent identity, permissions, trusted tool metadata, and trusted data classification.
2. Reject malformed or incomplete security context rather than assuming safe values.
3. Evaluate applicable organization, agent, tool, operation, data-classification, destination, and environment constraints.
4. Apply documented precedence:
   - Explicit DENY wins.
   - REQUIRE_APPROVAL applies when a matching approval rule applies and no deny wins.
   - Explicit ALLOW applies only when all required authorization checks pass.
   - No matching allow means DENY.
5. Return a structured decision with matched policy IDs and versions, reason codes, and safe human-readable explanations.
6. Persist the evaluation evidence through the audit workflow.

## Policy safety
- Never execute arbitrary Python, shell, SQL, or unrestricted expressions from policy definitions.
- Validate policy JSON against a strict schema.
- Use a small allowlisted condition language with typed operators.
- Validate policy changes and version them.
- Ensure policy evaluation is deterministic and testable.
- Do not trust caller-supplied role, tenant, data classification, risk score, or approval status.
- Unknown classification or destination must not silently become PUBLIC or INTERNAL.
- Avoid leaking confidential argument values in decision explanations.

## Risk score
If a numeric risk score is implemented, make it a transparent heuristic with named factors and documented weights. Do not describe it as a probability or validated security measurement. Authorization must not depend solely on an opaque score.

## Required tests
- Explicit deny overrides allow.
- No matching allow denies.
- Unauthorized agent/tool/operation denies.
- Confidential or restricted data cannot flow to prohibited destinations.
- Unknown classification follows conservative behavior.
- Expired/disabled policies do not match.
- Policy version used in an evaluation is recorded.
- Malformed policies fail validation.
- Evaluation is deterministic for identical inputs.

## Output
Keep decisions machine-readable and stable. Include decision, reason code, matched policies, policy versions, and any approval requirement. Do not expose secret policy internals to an untrusted agent.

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

Inspect `AGENTS.md`, policy types, evaluation callers, trusted classification sources, adapters, and tests first. Document policy ordering, versions, reason codes, simulation boundary, and any risk assumptions. Add deterministic unit tests for allow, absent context, DENY precedence, conflicts, and changed inputs; verify denied evaluations cannot invoke adapters. Record real examples, commands/results, and residual risks in `evidence/`; complete only when no LLM or caller claim can influence authorization.
