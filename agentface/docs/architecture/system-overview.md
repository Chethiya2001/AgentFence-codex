# System overview

AgentFence is one Next.js application. Route handlers parse HTTP requests and delegate to server services. The policy engine is a pure TypeScript module with no Next.js or database dependency. The initial adapter implementations are private functions in the gateway service, so route handlers cannot invoke them directly.

```mermaid
flowchart LR
 Agent -->|Bearer credential| Gateway[Route handler]
 Gateway --> Service[Gateway service]
 Service --> Policy[Pure policy engine]
 Policy -->|ALLOW| Adapter
 Policy -->|DENY / APPROVAL| Audit
 Adapter --> Audit
```

The present development mode uses an in-memory store. `prisma/schema.prisma` defines the intended PostgreSQL persistence boundary but is not yet connected at runtime.
