# Database design

The initial Prisma schema models organizations, users, agents, hashed agent credentials, tool requests, approvals, and audit events. Tenant-owned rows include `organizationId`; request idempotency is unique per agent and key; audit events have a tenant/time index. Prisma Migrate and a generated client are not configured yet, so the schema is not claimed as a live persistence layer.
