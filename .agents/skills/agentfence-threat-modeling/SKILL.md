---
name: agentfence-threat-modeling
description: Use when designing, changing, or reviewing AgentFence security boundaries, gateway flows, agent-to-tool integrations, data handling, tenant isolation, or any feature that could introduce an authorization bypass or expose protected resources.
---

# AgentFence Threat Modeling

## Purpose

Identify realistic attacks against AgentFence before implementation and verify that mitigations are enforced by code and regression tests. Treat threat modeling as an engineering activity, not a documentation-only exercise.

## When to use this skill

Use this skill:
- Before implementing a new gateway capability or protected-tool integration.
- When changing authentication, authorization, policy evaluation, approvals, data classification, tenant isolation, audit logging, or execution.
- When adding an external integration or accepting URLs, files, queries, or other untrusted input.
- After discovering a security defect or a new attack path.
- Before a competition release or security-sensitive demo.

## Required workflow

### 1. Establish scope and assets

Inspect the repository and identify the components involved. Do not assume the architecture or technology that is not present in the code.

Record relevant assets, such as:
- Agent credentials and identity records.
- Organization and tenant data.
- Tool permissions and policy definitions.
- Protected documents, customer records, and other business data.
- Pending approvals and approval decisions.
- Tool arguments and execution results.
- Audit events and operational secrets.

For each asset, state the confidentiality, integrity, and availability requirements.

### 2. Map trust boundaries and data flows

Trace the actual request path:

agent/client -> gateway authentication -> trusted identity and tenant resolution -> request validation and normalization -> data classification -> deterministic policy evaluation -> approval workflow when required -> adapter execution -> audit recording.

Identify every boundary where data or authority crosses:
- Untrusted agent input to trusted gateway code.
- Gateway to policy engine.
- Policy engine to approval service.
- Approval service to executor.
- Executor to external or sandbox tool.
- Tenant-scoped data access.
- Application to logs, metrics, and error reporting.

Mark which values are trusted, untrusted, derived, or externally supplied. Never treat a caller-supplied role, tenant ID, classification, reviewer identity, or approval status as authoritative without server-side verification.

### 3. Define attacker capabilities

For each scenario, state what the attacker can actually control. Consider:
- A malicious or compromised agent.
- A legitimate agent with excessive permissions.
- A user attempting to impersonate an agent or reviewer.
- A malicious instruction embedded in retrieved content.
- A malicious tenant attempting cross-tenant access.
- A compromised or misconfigured tool adapter.
- A network attacker replaying or modifying requests.
- An operator accidentally publishing an unsafe policy.

Do not assume an attacker can break cryptography or compromise the host unless the scenario explicitly includes that capability.

### 4. Analyze threats

Use STRIDE where useful, supplemented by concrete abuse cases. At minimum, assess the following relevant threats:

- Prompt injection causing an agent to request an unauthorized tool action.
- Direct gateway bypass or calling a protected adapter outside the gateway.
- Confused-deputy behavior where a privileged gateway or agent uses its authority on behalf of an untrusted caller.
- Agent impersonation, credential theft, replay, or revoked-key reuse.
- Privilege escalation through caller-controlled roles, tenant IDs, tool names, or policy context.
- Cross-tenant reads, writes, searches, or identifier enumeration.
- Approval replay, self-approval, stale approval, or approval for modified arguments.
- Time-of-check/time-of-use races between policy evaluation and execution.
- Argument substitution, normalization discrepancies, or mutation after approval.
- Data exfiltration through tool destinations, email, URLs, logs, errors, or generated artifacts.
- SSRF or unsafe outbound requests if adapters accept URLs or network destinations.
- Injection into database queries, shell commands, templates, or downstream tools.
- Duplicate side effects caused by retries or concurrent requests.
- Audit tampering, omission, or sensitive-data leakage.
- Denial of service through expensive requests, loops, oversized payloads, or uncontrolled concurrency.

Only include threats applicable to the inspected system; explain exclusions where they matter.

### 5. Prioritize and specify mitigations

For every material threat, record:
- Asset and trust boundary.
- Attacker capability and preconditions.
- Attack path.
- Impact.
- Likelihood rationale.
- Severity or priority.
- Required mitigation.
- Code location or component responsible.
- Regression test that demonstrates the mitigation.

Prioritize authorization bypass, cross-tenant exposure, unauthorized side effects, credential compromise, and approval bypass above cosmetic or low-impact issues.

Do not claim a threat is mitigated merely because a prompt, UI warning, or README says so. Require server-side enforcement.

## AgentFence non-negotiable security invariants

1. Authorization is deterministic; an LLM must never grant, modify, or override a permission decision.
2. The policy engine denies by default.
3. An explicit DENY takes precedence over any ALLOW.
4. Missing, malformed, ambiguous, or unavailable authorization context must not produce an ALLOW.
5. Identity, tenant, role, permissions, reviewer authority, and data classification must come from trusted server-side sources or validated evidence.
6. Protected adapters must not be reachable through an alternate application path that bypasses the gateway.
7. The executor must use the same immutable, normalized arguments that were evaluated and, where applicable, approved.
8. Approval must be bound to the exact request identity, arguments, relevant policy version, intended tool, tenant, and expiry.
9. Any material request change requires fresh evaluation and approval.
10. Expired, revoked, rejected, or already-consumed approvals cannot authorize execution.
11. Fail closed for protected actions when required security dependencies are unavailable.
12. Idempotency and concurrency controls must prevent unintended duplicate side effects.
13. Logs and audit events must not expose credentials, tokens, or unnecessary sensitive payloads.
14. Demo tools must use fictional data and safe mock side effects.

## Design guidance

- Prefer explicit allowlists for tools, operations, destinations, and adapter capabilities.
- Validate and normalize input once at a clearly defined boundary; preserve the resulting immutable representation through evaluation and execution.
- Avoid arbitrary Python, SQL, shell, or expression evaluation in policy definitions.
- Apply tenant scoping in the data-access layer, not only in UI filters.
- Validate outbound destinations and block unsafe network ranges when URL fetching is supported.
- Use parameterized database operations and safe process APIs.
- Apply payload limits, timeouts, rate limits, and bounded concurrency where relevant.
- Separate policy decision evidence from natural-language explanations. Explanations may describe a decision but cannot change it.
- Treat retrieved documents, tool outputs, and agent-generated content as untrusted data.
- Keep error responses useful without disclosing secrets or cross-tenant existence.

## Required deliverables

For a substantial feature, produce or update:
1. A concise threat model in `docs/security/` or the repository's established security-documentation location.
2. A data-flow and trust-boundary description.
3. A prioritized threat/mitigation table.
4. Tests for the highest-risk attack paths.
5. A list of residual risks and assumptions.

Do not create duplicate documentation if an equivalent maintained artifact already exists; update it instead.

## Validation checklist

Before declaring the review complete, verify:
- [ ] All relevant entry points and execution paths were inspected.
- [ ] Trust boundaries and trusted/untrusted inputs are documented.
- [ ] Relevant threats above were considered.
- [ ] Every high-priority threat has a server-side mitigation or is explicitly unresolved.
- [ ] Tests exercise attack attempts, not just successful paths.
- [ ] Denied requests are proven not to invoke protected adapters.
- [ ] Cross-tenant access attempts are tested.
- [ ] Approval replay and changed-argument cases are tested where approvals exist.
- [ ] Sensitive values are not emitted in logs or error messages.
- [ ] Residual risks are reported honestly.

## Reporting rules

Distinguish clearly between:
- Implemented and tested mitigations.
- Implemented but not yet tested mitigations.
- Planned mitigations.
- Accepted residual risks.

Never describe AgentFence as unbreakable, fully secure, tamper-proof, or production-ready solely because this review was performed.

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

Before modeling inspect `AGENTS.md`, actual entry points, data stores, integrations, tests, and prior findings. Record assets, trust boundaries, attacker capabilities, threat/impact/likelihood, mitigations, test mapping, and residual risk in `docs/security/` or the established evidence location. Test highest-risk attack attempts where implementation exists; otherwise label mitigations planned. Complete only when the model distinguishes implemented/tested controls from proposals and links real verification.
