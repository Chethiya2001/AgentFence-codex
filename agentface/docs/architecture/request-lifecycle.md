# Request lifecycle

1. The route handler reads JSON and the `Authorization` header.
2. The service hashes and compares the bearer agent credential.
3. Zod validates the supported tool ID, object arguments, and idempotency key.
4. Arguments are recursively key-sorted and hashed.
5. Server-owned agent permissions and resource classification form trusted context.
6. The pure evaluator applies matching policies in deterministic order: any deny wins, then approval, then allow, otherwise deny.
7. A decision, request, and audit event are recorded transactionally in PostgreSQL.
8. An `ALLOW` request is atomically claimed before the mock adapter runs. A repeated execute call returns `already_executed` and does not run the adapter again.
9. An approval-required request remains pending until an authenticated organization administrator approves it in the dashboard. Approval is scoped to the request's stored normalized argument hash and expires after 15 minutes.
10. `execute` reuses the stored request for the agent/idempotency key; it never executes caller-supplied replacement arguments.

Approval decisions are server-authorized, tenant-scoped, and audited. Rejected, expired, and pending approvals cannot reach an adapter. The mock adapter has deterministic demo output; production adapters and their delivery reconciliation are not implemented.
