# Gateway API

## `POST /api/v1/gateway/evaluate`

Authentication: `Authorization: Bearer <agent-key>`.

```json
{"toolId":"read_internal_document","arguments":{"documentId":"employee-handbook"},"idempotencyKey":"demo-request-001"}
```

Returns `200` with a request identifier and `ALLOW`, `DENY`, or `REQUIRE_APPROVAL`; malformed input is `400`; missing, invalid, expired, or revoked credentials are `401`.

## `POST /api/v1/gateway/execute`

Uses the same request. It invokes a private mock adapter only for `ALLOW`. A denied action returns `403`; an approval-required action returns `202` and never invokes an adapter.

## `GET /api/health`

Unauthenticated liveness endpoint returning a timestamp and service name.
