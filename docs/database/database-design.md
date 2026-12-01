# Database design

The Prisma schema models organizations, users, agents, hashed agent credentials, tool requests, approvals, sessions, and audit events. Tenant-owned rows include `organizationId`; request idempotency is unique per agent and key; audit events have a tenant/time index. Prisma Migrate and the generated Prisma client are configured through `prisma.config.ts` and used at runtime.

Approvals have one request, one argument hash, a reviewer, status, and expiry. The gateway stores only credential hashes and session-token hashes. Request arguments are retained as JSON for the local mock workflow; treat them as sensitive operational data when defining retention for production.
