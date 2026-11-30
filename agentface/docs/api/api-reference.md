# Gateway API

## `POST /api/v1/gateway/evaluate`

Authentication: `Authorization: Bearer <agent-key>`.

```json
{"toolId":"read_internal_document","arguments":{"documentId":"employee-handbook"},"idempotencyKey":"demo-request-001"}
```

Returns `200` with a request identifier and `ALLOW`, `DENY`, or `REQUIRE_APPROVAL`; malformed input is `400`; missing, invalid, expired, or revoked credentials are `401`. Repeating an idempotency key for the same authenticated agent returns the original stored request.

## `POST /api/v1/gateway/execute`

Uses the same request. It invokes a private mock adapter only for `ALLOW`, or for an unexpired administrator-approved request. A denied action returns `403`; a pending, rejected, or expired approval returns `202` and never invokes an adapter. A previously executed request returns `200` with `result.status: "already_executed"` without another adapter call.

## Approval review

`/approvals` is a session-authenticated dashboard page. Only an `ADMIN` user in the request's organization can approve or reject a pending request. The page is not a public API and no agent credential can decide an approval.

## Client API access

After signing in, a client can open `/api-access` to create an agent credential. AgentFence generates a high-entropy `af_live_` key, stores only its SHA-256 hash, and displays the plaintext value exactly once. The first client key is limited to `read_internal_document`; its organization receives a matching public-document allow policy. Keys can be revoked from the same page and revoked keys immediately fail gateway authentication.

The registered adapter is still a safe mock. Creating a credential does not grant access to email, customer systems, or any real external provider.

## `GET /api/health`

Unauthenticated liveness endpoint returning a timestamp and service name.
