# Deterministic policy engine

`server/policy-engine/index.ts` consumes trusted server context and policies. It cannot execute policy-supplied code. A policy may match tool ID, classification, destination, and required permission. Matches are ordered by descending priority then ID. A matching `DENY` always wins; otherwise approval wins over allow; no allow is deny.

Gateway input validation uses Zod. Credentials are resolved from PostgreSQL and stored as hashes only. Regression tests cover missing identity, default deny, deny precedence, approval precedence, and stable argument canonicalization.

Approval execution is bound to the stored request and its normalized argument hash. The request status is atomically claimed before mock execution, so retries do not invoke the mock adapter again. This does not establish exactly-once behavior for a future external adapter; such adapters must supply their own idempotency and reconciliation design.
