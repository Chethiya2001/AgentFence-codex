# Request lifecycle

1. The route handler enforces per-instance rate limiting, reads JSON, and reads the `Authorization` header.
2. The service hashes and compares the bearer agent credential (rejecting unknown, revoked, expired, or inactive agents).
3. Zod validates the supported tool ID, per-tool argument shape, and idempotency key.
4. Arguments are recursively key-sorted and hashed.
5. Idempotency lookup verifies that any existing `(agent, idempotencyKey)` record matches the exact `(toolId, argumentHash)`, returning `409` on mismatch.
6. Server-owned agent permissions and conservative server-side classification/destination form trusted context.
7. The pure evaluator applies matching policies in deterministic order: any deny wins, then approval, then allow, otherwise deny.
8. A decision, request, optional approval (15-minute TTL), and audit event are recorded transactionally in PostgreSQL.
9. An `ALLOW` request is atomically claimed and audited before the mock adapter runs. A repeated execute call returns `already_executed` and does not run the adapter again.
10. An approval-required request remains pending until an authenticated user in the organization approves or rejects it in the dashboard. Rejection marks the request `DENIED` and subsequent `execute` calls return `403`. Approval is scoped to the request's stored normalized argument hash and expires after 15 minutes.
11. `execute` re-checks current agent permissions and active policies before claiming execution and never executes caller-supplied replacement arguments.

Approval decisions are server-authorized, tenant-scoped, and audited. Rejected, expired, and pending approvals cannot reach an adapter. The mock adapter has deterministic demo output; production adapters and their delivery reconciliation are not implemented.
