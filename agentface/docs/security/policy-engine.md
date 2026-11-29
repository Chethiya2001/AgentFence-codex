# Deterministic policy engine

`server/policy-engine/index.ts` consumes trusted server context and policies. It cannot execute policy-supplied code. A policy may match tool ID, classification, destination, and required permission. Matches are ordered by descending priority then ID. A matching `DENY` always wins; otherwise approval wins over allow; no allow is deny.

Security tests cover missing identity, default deny, and deny precedence. Gateway input validation uses Zod. The current credential store is in-memory for demonstration; stored production credentials must remain hashes only.
