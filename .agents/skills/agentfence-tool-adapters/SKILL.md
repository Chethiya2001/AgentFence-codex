---
name: agentfence-tool-adapters
description: Add or modify AgentFence tool adapters, AI-agent framework integrations, SDK clients, MCP integration, or protected tool execution interfaces.
---

# AgentFence Tool Adapters and Integrations

## Purpose
Adapters connect normalized AgentFence requests to tools. The gateway owns authorization; adapters own controlled execution. An agent must not call a protected adapter directly.

## Adapter contract
Use a narrow typed interface with:
- Stable tool identifier.
- Supported operations and input schema.
- Required permission metadata.
- Trusted data classification metadata where available.
- Execute method receiving the exact validated arguments authorized by the gateway.
- Structured result and safe error representation.

## Rules
- Register tools explicitly; do not dynamically import arbitrary code from request data.
- Validate arguments against strict schemas before execution.
- Never use eval, exec, arbitrary shell commands, or unrestricted SQL from agent arguments.
- Use parameterized SQL and constrained query operations.
- Constrain file access to configured demo directories and prevent path traversal.
- Use a mock email outbox for demos; never send real external email by default.
- Set timeouts and resource limits.
- Make side effects idempotent where possible.
- Redact sensitive results before returning them to the agent.
- Treat tool output as untrusted content; it may contain prompt injection.
- Keep provider/framework integrations optional and isolated.

## Framework integration
Normalize incoming requests from LangChain, LangGraph, MCP, or custom agents into the same AgentFence contract. Do not let a framework-specific callback bypass gateway authentication or policy evaluation.

## SDK
If building a TypeScript/JavaScript SDK, provide typed request contracts and Zod schemas, explicit authentication configuration, timeout handling, structured exceptions, and no hidden credential persistence. Include an example agent that uses only the gateway client.

## Testing
Use fake tools and fictional data. Test invalid arguments, permission failures, timeout behavior, duplicate requests, adapter errors, and proof that denied requests never invoke an adapter.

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

## Workflow, evidence, and completion

Inspect `AGENTS.md`, gateway lifecycle, adapter registry, schemas, policy/approval paths, and existing tests before work. Define a narrow typed adapter contract and ensure only the gateway can call it. Normalize once, make arguments immutable, use idempotency where supported, and mock side effects. Test invalid input, denial/no invocation, timeout/error, retries, and approved exact-argument execution. Update adapter/API docs and record actual commands/results, mock proof, human review, and remaining risks in `evidence/`; do not claim external exactly-once behavior.
