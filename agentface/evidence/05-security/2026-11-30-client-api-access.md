# Client API access

- Status: executed
- Design: a signed-in user creates an agent credential only inside their server-derived organization. The plaintext key is generated with `randomBytes`, shown once through the form response, and only its SHA-256 hash is persisted.
- Scope: newly issued keys receive only `documents:read` and a tenant-scoped policy allowing the safe public-document mock tool. Credential creation and revocation are audited.
- Validation: `npm.cmd test` passed (6/6), `npm.cmd run lint` passed, and `npm.cmd run build` passed.
- Residual risk: no rate limiting or live external adapter is implemented. This must not be represented as access to real email or customer systems.
