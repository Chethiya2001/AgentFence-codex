# Gateway API

## `POST /api/v1/gateway/evaluate`

Authentication: `Authorization: Bearer <agent-key>`.

```json
{"toolId":"read_internal_document","arguments":{"documentId":"employee-handbook"},"idempotencyKey":"demo-request-001"}
```

Returns `200` with a request identifier and `ALLOW`, `DENY`, or `REQUIRE_APPROVAL`; malformed input or invalid tool arguments return `400`; missing, invalid, expired, or revoked credentials return `401`; reusing an idempotency key with a different tool or different arguments returns `409` (`idempotency_key_mismatch`); rate-limited requests return `429`.

## `POST /api/v1/gateway/execute`

Uses the same request. It invokes a private mock adapter only for `ALLOW`, or for an unexpired reviewer-approved request after re-checking current permissions and policies. A denied action, rejected approval, or expired approval returns `403` and never invokes an adapter; a pending approval returns `202`. A previously executed request returns `200` with `result.status: "already_executed"` without another adapter call.

## Approval review

`/approvals` is a session-authenticated dashboard page. Any signed-in user in the request's organization can approve or reject a pending request. The page is not a public API and no agent credential can decide an approval.

## Client API access

Any signed-in user can open `/api-access` to create an agent credential (optionally targeting an existing agent and setting a 30-day or 90-day expiry). AgentFence generates a high-entropy `af_live_` key and stores two values: a SHA-256 hash, which the gateway uses to authenticate, and an AES-256-GCM ciphertext encrypted with `API_KEY_ENCRYPTION_KEY`, so any member of the organization can copy or show an active key later. Every reveal is recorded as a `CREDENTIAL_REVEALED` audit event. Keys created before this column existed have no ciphertext and cannot be revealed. Newly created agents start with `documents:read` and can have their permissions or active status updated from `/agents`.

Users can **revoke** a key (it stays listed as revoked and immediately fails gateway authentication) or **delete** it (the credential row is removed; the agent and its request history are kept). Both are audited.

The registered adapter is still a safe mock. Creating a credential does not grant access to email, customer systems, or any real external provider.

## `GET /api/health`

Unauthenticated readiness/liveness endpoint returning a timestamp, service name, and database connectivity status (`200` when reachable, `503` when degraded).
