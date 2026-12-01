# Product decisions

Each decision lists the choice, the reason, and the trade-off accepted.

| # | Decision | Reason | Trade-off |
| --- | --- | --- | --- |
| P1 | **One gateway for all tool calls**: `POST /api/v1/gateway/evaluate` (preview a decision) and `/execute` (run the tool if allowed) | One integration point for developers; adapters are private, so no route can call a tool directly | Agents must be changed to call the gateway instead of tools |
| P2 | **Default deny; a matching DENY always wins**, then REQUIRE_APPROVAL, then ALLOW | Fail-closed and predictable. Priority only orders the policies that matched; it can't let an ALLOW override a DENY | Admins must write explicit ALLOW policies |
| P3 | **Deterministic, non-AI policy engine** (pure TypeScript) | Decisions must be reproducible, testable and explainable; an LLM judge could be manipulated by prompt injection | Less flexible than natural-language rules |
| P4 | **Human approval tied to the argument hash**, with a 15-minute expiry | An approval authorizes exactly one action, not a category of actions | Reviewers must act within the expiry window |
| P5 | **Re-check permissions and policies at execution time** after approval | Revoking access or adding a DENY after approval must still block the action (protects against acting on stale checks) | One more policy evaluation per execution |
| P6 | **Idempotency key required on every call**; reusing a key with different arguments returns `409` | Safe retries without duplicate side effects | Clients must generate unique keys |
| P7 | **Mock adapters only** in this release | Demonstrates enforcement without touching real email or customer systems | Not production-ready for real tools; stated wherever keys are issued |
| P8 | **Self-service signup creates a new workspace (organization)**; the creator is its admin | Lets a new team start without an operator. Every user is scoped to exactly one organization | No join-existing-org flow yet (no invites by link or domain) |
| P9 | **Two roles: ADMIN and member (`CLIENT`)**. Only user management is admin-only; members can approve, manage keys and policies | Keeps small teams productive and puts the sensitive power (who has access) with admins | Members can change policy. Stricter separation can come later |
| P10 | **API keys can be revealed again** (stored encrypted with AES-256-GCM as well as hashed); every reveal is audited | Usability: a user who loses a one-time key would otherwise have to revoke it and reconfigure the agent. Introduced in commit `5203619` (migration `credential_secret_ciphertext`) | Weaker than show-once: anyone who holds the encryption key plus database access can decrypt keys. Mitigated by audit events and key rotation |
| P11 | **New workspaces get safe default policies** (block confidential external transfer; review external email) | Sensible protection from the first minute | Admins may need to adjust them |
| P12 | **Console requires login; marketing page, docs and health check are public** | The console holds tenant data; the docs need to be readable before signup | — |

## Explicitly rejected

- **Show-once API keys:** replaced by P10 after usability feedback.
- **Adding an auth library (Auth.js/NextAuth):** a small DB-backed session implementation was chosen instead (see [architecture-decisions](../02-planning-and-architecture/architecture-decisions.md), AD5).
- **Policy priority that can override DENY:** rejected as unsafe (P2).
