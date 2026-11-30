import assert from "node:assert/strict";
import test from "node:test";
import { argumentHash, normalizeArguments } from "../server/gateway/contracts";
import { evaluatePolicies } from "../server/policy-engine";
import { createApiSecret, hashApiSecret } from "../server/api-access/secret";

const context = { organizationId: "org-a", agentId: "agent-a", toolId: "email", permissions: ["email:send"], classification: "CONFIDENTIAL" as const, destination: "EXTERNAL" as const };
const policy = (effect: "ALLOW" | "DENY" | "REQUIRE_APPROVAL", priority = 1) => ({ id: effect, version: 1, name: effect, effect, priority, enabled: true });

test("defaults to deny without an allow policy", () => assert.equal(evaluatePolicies(context, []).decision, "DENY"));
test("deny deterministically overrides allow", () => assert.equal(evaluatePolicies(context, [policy("ALLOW"), policy("DENY", 99)]).decision, "DENY"));
test("approval overrides allow when no deny matches", () => assert.equal(evaluatePolicies(context, [policy("ALLOW"), policy("REQUIRE_APPROVAL")]).decision, "REQUIRE_APPROVAL"));
test("missing trusted identity fails closed", () => assert.equal(evaluatePolicies(null, [policy("ALLOW")]).decision, "DENY"));
test("canonical argument hashes ignore object key order", () => {
  assert.deepEqual(normalizeArguments({ b: { z: 1, a: 2 }, a: ["x"] }), { a: ["x"], b: { a: 2, z: 1 } });
  assert.equal(argumentHash({ b: 2, a: 1 }), argumentHash({ a: 1, b: 2 }));
});

test("API keys are high-entropy prefixed values and are hashed before storage", () => {
  const first = createApiSecret();
  const second = createApiSecret();
  assert.match(first, /^af_live_[A-Za-z0-9_-]{43}$/);
  assert.notEqual(first, second);
  assert.match(hashApiSecret(first), /^[a-f0-9]{64}$/);
  assert.notEqual(hashApiSecret(first), first);
});
