# System overview

AgentFence is one Next.js application backed by PostgreSQL through Prisma. Route handlers parse HTTP requests and delegate to server services. The policy engine is a pure TypeScript module with no Next.js or database dependency. Mock adapters are private functions in the gateway service, so route handlers cannot invoke them directly.

```mermaid
flowchart LR
 Agent -->|Bearer credential| Gateway[Route handler]
 Gateway --> Service[Gateway service]
 Service --> Policy[Pure policy engine]
 Policy -->|ALLOW| Adapter
 Policy -->|DENY / approval| Audit
 Adapter --> Audit
```

The gateway stores requests, decisions, approval state, and audit events in PostgreSQL. The dashboard provides overview, agents, policies, requests, approvals, users, settings, and audit views. These views are tenant-scoped and include approval decisions, policy management (create/toggle/delete/simulate), agent status and permission updates, API key management, and admin-only user management. Registered adapters remain mock-only; no route accepts direct adapter invocation.
