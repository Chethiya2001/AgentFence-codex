# Request lifecycle

1. The route handler reads JSON and the `Authorization` header.
2. The service hashes and compares the bearer agent credential.
3. Zod validates the supported tool ID, object arguments, and idempotency key.
4. Arguments are recursively key-sorted and hashed.
5. Server-owned agent permissions and resource classification form trusted context.
6. The pure evaluator applies matching policies in deterministic order: any deny wins, then approval, then allow, otherwise deny.
7. A decision is recorded in the demo audit store. Only allowed `execute` calls reach an adapter.

Approval creation is present for review decisions; reviewer approval and replayed execution are not yet exposed as endpoints.
