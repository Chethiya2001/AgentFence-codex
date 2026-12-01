import assert from "node:assert/strict";
import test from "node:test";
import { argumentHash, normalizeArguments } from "../server/gateway/contracts";
import { evaluatePolicies, type Policy } from "../server/policy-engine";
import { createApiSecret, hashApiSecret } from "../server/api-access/secret";

const context = {
  organizationId: "org-a",
  agentId: "agent-a",
  toolId: "send_external_email",
  permissions: ["email:send"],
  classification: "CONFIDENTIAL" as const,
  destination: "EXTERNAL" as const,
};

const policy = (
  effect: Policy["effect"],
  overrides: Partial<Policy> = {},
): Policy => ({
  id: effect,
  version: 1,
  name: effect,
  effect,
  priority: 1,
  enabled: true,
  ...overrides,
});

test("defaults to deny without an allow policy", () => {
  assert.equal(evaluatePolicies(context, []).decision, "DENY");
});

test("deny deterministically overrides allow regardless of priority", () => {
  const result = evaluatePolicies(context, [
    policy("ALLOW", { id: "allow-high", priority: 100 }),
    policy("DENY", { id: "deny-low", priority: 1 }),
  ]);
  assert.equal(result.decision, "DENY");
  assert.deepEqual(
    result.matchingPolicies.map((m) => m.id),
    ["allow-high", "deny-low"],
  );
});

test("approval overrides allow when no deny matches", () => {
  assert.equal(
    evaluatePolicies(context, [policy("ALLOW"), policy("REQUIRE_APPROVAL")]).decision,
    "REQUIRE_APPROVAL",
  );
});

test("disabled policies never match", () => {
  assert.equal(
    evaluatePolicies(context, [policy("ALLOW", { enabled: false })]).decision,
    "DENY",
  );
});

test("mismatched tool, classification, destination, or requiredPermission do not match", () => {
  assert.equal(
    evaluatePolicies(context, [policy("ALLOW", { toolId: "read_internal_document" })]).decision,
    "DENY",
  );
  assert.equal(
    evaluatePolicies(context, [policy("ALLOW", { classification: "PUBLIC" })]).decision,
    "DENY",
  );
  assert.equal(
    evaluatePolicies(context, [policy("ALLOW", { destination: "INTERNAL" })]).decision,
    "DENY",
  );
  assert.equal(
    evaluatePolicies(context, [policy("ALLOW", { requiredPermission: "customers:read" })]).decision,
    "DENY",
  );
});

test("missing or incomplete trusted identity fails closed", () => {
  assert.equal(evaluatePolicies(null, [policy("ALLOW")]).decision, "DENY");
  assert.equal(
    evaluatePolicies({ ...context, organizationId: "" }, [policy("ALLOW")]).decision,
    "DENY",
  );
  assert.equal(
    evaluatePolicies({ ...context, agentId: "" }, [policy("ALLOW")]).decision,
    "DENY",
  );
});

test("canonical argument hashes ignore object key order and undefined properties", () => {
  assert.deepEqual(
    normalizeArguments({ b: { z: 1, a: 2, empty: undefined }, a: ["x"] }),
    { a: ["x"], b: { a: 2, z: 1 } },
  );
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
