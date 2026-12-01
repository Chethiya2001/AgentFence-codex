---
name: agentfence-identity-approvals
description: Use when implementing or reviewing AgentFence agent authentication, credential lifecycle, trusted identity and tenant resolution, reviewer authorization, human approvals, approval expiry, replay prevention, or approval-to-execution binding.
---

# AgentFence Identity and Approval Security

## Purpose

Ensure that AgentFence derives authority from trusted server-side identity and that human approval authorizes only the exact action that was reviewed. Authentication, authorization, and approval are separate concerns and must not be conflated.

## When to use this skill

Use this skill when:
- Creating or changing agent authentication or API credentials.
- Resolving organization, tenant, user, role, or agent permissions.
- Adding or changing approval workflows.
- Changing request hashing, canonicalization, idempotency, expiry, or execution state transitions.
- Adding reviewer roles, delegation, or separation-of-duties rules.
- Investigating impersonation, replay, privilege escalation, or approval bypass.

## 1. Inspect before designing

First inspect the current repository:
- Existing authentication mechanism and credential storage.
- Agent, user, organization, tenant, role, and permission models.
- Gateway request schema and normalization.
- Policy evaluation records and policy versioning.
- Approval and execution models.
- Transaction boundaries and concurrency strategy.
- Existing audit events and tests.

Follow existing project conventions where safe. Do not introduce a new authentication protocol, cryptographic primitive, or dependency without a documented need.

## 2. Keep security concepts separate

- **Authentication:** establishes which agent or human principal is making the request.
- **Identity resolution:** loads authoritative server-side identity and tenant context.
- **Authorization:** determines whether that authenticated principal may perform the requested action.
- **Approval:** records a permitted reviewer decision for one specific action that has already passed the required authorization workflow.
- **Execution:** performs the exact authorized action through the controlled adapter.

A valid credential does not imply permission to use every tool. An approval does not replace agent authentication or policy evaluation.

## 3. Agent credential lifecycle

When credentials are implemented, require:
- High-entropy credentials generated using an appropriate cryptographically secure random source.
- Store only a secure verifier/hash, never the reusable plaintext secret.
- Show a newly generated secret only at creation time if the product requires client retrieval.
- Associate credentials with a specific agent and tenant using server-side records.
- Track status, creation time, expiry, last-used time, and revocation where appropriate.
- Support revocation and ensure revoked credentials stop working promptly.
- Support rotation without silently widening permissions.
- Avoid putting credentials in URLs, logs, analytics, exception messages, or source control.
- Use constant-time comparison where the chosen verifier design requires it.
- Apply rate limits and safe failure responses to authentication endpoints.
- Do not reveal whether an unknown agent, tenant, or credential exists through distinguishable public errors.

Do not invent a custom password-hashing or token scheme. Select a well-maintained, suitable library after inspecting project dependencies and documenting the design.

## 4. Trusted identity and tenant resolution

For every gateway request:
1. Authenticate the credential.
2. Resolve the agent record from the credential's server-side association.
3. Resolve the tenant/organization from that record.
4. Load current permissions and agent status from trusted storage.
5. Reject disabled, expired, revoked, or unknown principals.
6. Construct an immutable authorization context for downstream evaluation.

Never trust caller-supplied fields such as:
- `tenant_id`
- `organization_id`
- `agent_id`
- `user_id`
- `role`
- `permissions`
- `is_admin`
- `is_approved`
- `classification`

If such fields are accepted for display or correlation, they must not override the authoritative context. Prefer rejecting conflicting identity claims.

All reads and writes must be tenant-scoped server-side. Test attempts to substitute identifiers belonging to another tenant.

## 5. Reviewer authorization and separation of duties

Before allowing a human approval decision:
- Authenticate the reviewer independently of the agent.
- Resolve reviewer identity and tenant from trusted server-side data.
- Verify the reviewer has the required approval permission for this action and risk level.
- Verify the reviewer belongs to the same tenant as the request.
- Enforce separation of duties where configured; at minimum, do not allow an agent credential to approve its own request.
- Prevent unauthorized users from listing, reading, or deciding approvals outside their scope.
- Record the reviewer principal and the permission basis used for the decision.

Do not rely on a hidden UI button or client-side role check as authorization.

## 6. Approval state machine

Use explicit, validated state transitions. Adapt names to the existing domain model, but preserve the semantics:

PENDING -> APPROVED
PENDING -> REJECTED
PENDING -> EXPIRED
PENDING -> CANCELLED

Terminal states must not transition back to PENDING or be reused. APPROVED must not be consumed more than once.

Define and enforce:
- Who may create an approval request.
- Who may view it.
- Who may approve or reject it.
- Expiration behavior.
- Cancellation behavior.
- Whether multiple reviewers or quorum are supported.
- What happens when the agent, credential, policy, or tool is disabled before execution.

Do not add quorum or delegation unless the product requires it. Keep the first implementation small and explicit.

## 7. Bind approval to the exact action

An approval must not be a generic permission such as "allow this agent to send email."

Bind the approval to a canonical representation of at least:
- Request ID or unique request identity.
- Tenant and authenticated agent identity.
- Tool and operation.
- Normalized arguments or a cryptographic digest of them.
- Relevant policy version or evaluation identity.
- Expiration.
- Any destination or resource identifiers that materially affect the action.

Use a documented canonicalization method before computing a digest. Avoid unstable representations whose output changes due to dictionary ordering, whitespace, floating-point formatting, or serialization differences.

At execution time:
1. Re-authenticate or validate the current principal as required by the design.
2. Load the approval from trusted storage.
3. Confirm it is APPROVED, unexpired, unconsumed, and in the correct tenant.
4. Confirm the request, agent, tool, operation, arguments digest, and policy/evaluation binding match.
5. Re-check current permissions and any policy conditions that must remain valid.
6. Atomically claim/consume the approval and authorize execution.
7. Execute the exact immutable normalized arguments that were evaluated and approved.

If any bound value differs, reject and require fresh evaluation and approval.

Do not trust an approval ID supplied by a client without checking all bindings.

## 8. Concurrency, replay, and time-of-check/time-of-use

Protect state transitions and side effects against concurrent requests:
- Use database transactions and appropriate row-level locking, conditional updates, or uniqueness constraints supported by the selected database.
- Ensure only one concurrent decision can transition a pending approval.
- Ensure only one execution can consume an approval.
- Use idempotency keys scoped to the authenticated principal/tenant and operation.
- Define behavior for retries after timeout when the adapter may have completed the side effect.
- Never assume an HTTP retry means the previous attempt did not execute.
- Use timezone-aware UTC timestamps for persisted expiry values.
- Check expiry at the authoritative server boundary, not only in the UI.
- Define a safe policy for clock skew if distributed components are introduced.

Do not claim exactly-once external execution unless the downstream system provides the required guarantees. Where that cannot be guaranteed, document the at-least-once/uncertain-outcome behavior and use adapter-specific idempotency or reconciliation.

## 9. Audit requirements

Record security-relevant events, including:
- Credential created, rotated, revoked, expired, or rejected.
- Authentication success/failure where appropriate and safe.
- Identity/tenant resolution failures.
- Approval created, viewed where required, approved, rejected, expired, cancelled, or consumed.
- Reviewer identity and authorization result.
- Binding mismatch or replay attempt.
- Execution authorization and final outcome.

Audit records should include stable identifiers, timestamps, actor identity, tenant, action, decision, and correlation/request IDs as appropriate. Do not log plaintext credentials, access tokens, or unnecessary sensitive arguments. Prefer safe redaction and structured fields.

## 10. Required tests

Add tests appropriate to the changed behavior. At minimum, cover relevant cases:

### Authentication and identity
- Unknown, malformed, expired, revoked, and disabled credentials are rejected.
- A valid credential resolves the correct agent and tenant.
- Caller-supplied tenant, role, or permissions cannot elevate authority.
- Revocation prevents subsequent requests.
- One tenant cannot access another tenant's agents, requests, approvals, or audit events.

### Reviewer authorization
- Unauthorized reviewer cannot approve or reject.
- Cross-tenant reviewer cannot decide an approval.
- Agent credentials cannot act as reviewers.
- Self-approval is rejected where separation of duties applies.
- UI visibility does not substitute for backend authorization.

### Approval binding and lifecycle
- Only PENDING can transition to APPROVED or REJECTED.
- Expired approvals cannot execute.
- Rejected, cancelled, consumed, or otherwise terminal approvals cannot execute.
- Modified arguments invalidate the approval.
- Modified tool, operation, agent, tenant, or bound policy/evaluation invalidates the approval.
- A second execution attempt cannot consume the same approval.
- Concurrent approval decisions produce one valid transition.
- Concurrent execution attempts produce at most one authorized consumption.
- Policy or permission changes follow the documented revalidation behavior.

### Side-effect boundary
- Every failed authentication, authorization, approval, expiry, or binding check results in zero adapter invocations.
- The adapter receives exactly the normalized arguments whose digest was approved.
- Retries do not cause duplicate mock side effects under the documented idempotency contract.

Use fake credentials, fictional identities, and mock adapters in tests. Never use real customer data or live external side effects.

## 11. Implementation guidance

- Keep identity resolution and approval lifecycle in focused services.
- Keep HTTP handlers thin; they should validate transport input and call domain services.
- Enforce critical transitions in the service/database layer, not only in Pydantic schemas or frontend code.
- Prefer database constraints for uniqueness and valid references where practical.
- Use explicit enums and transition functions rather than scattered string comparisons.
- Keep request canonicalization in one tested module.
- Keep approval decisions separate from policy decisions.
- Avoid returning sensitive credential material after creation.
- Make errors actionable to legitimate operators without exposing cross-tenant data.

## 12. Completion criteria

Before marking a task complete:
- [ ] Authentication and identity sources are explicit.
- [ ] Tenant and permissions are server-derived.
- [ ] Reviewer authorization is enforced server-side.
- [ ] Approval transitions are explicit and validated.
- [ ] Approval binds to the exact normalized action.
- [ ] Expiry, replay, and concurrent execution are addressed.
- [ ] Failed checks cannot invoke protected adapters.
- [ ] Audit events are recorded without secrets.
- [ ] Relevant unit, integration, and security tests pass.
- [ ] Limitations and unimplemented controls are reported honestly.

Never claim exactly-once execution, complete replay prevention, or production-grade identity security unless the implementation and tests substantiate those claims.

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

Inspect `AGENTS.md`, credential/identity models, normalization, policy/approval/execution services, transaction boundaries, audit paths, and tests before changes. Document credential lifecycle, trusted resolution, reviewer permissions, transition table, canonical binding/digest, expiry/replay behavior, and uncertainty around external execution. Add tests for cross-tenant access, caller-claim escalation, reviewer misuse, changed arguments, expiry, replay/concurrency, and zero adapter calls on failures. Record actual results, review, and residual risks in security evidence; never claim exactly-once execution without proof.
