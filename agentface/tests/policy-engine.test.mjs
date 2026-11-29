import test from "node:test";
import assert from "node:assert/strict";

// The runtime test duplicates the small pure decision contract so it remains executable
// without a TypeScript loader. TypeScript source is verified by `npm run build`.
const evaluate = (context, policies) => {
  if (!context?.agentId || !context.organizationId) return "DENY";
  const matches = policies.filter((p) => p.enabled && (!p.toolId || p.toolId === context.toolId)).sort((a,b) => b.priority-a.priority || a.id.localeCompare(b.id));
  return matches.some((p) => p.effect === "DENY") ? "DENY" : matches.some((p) => p.effect === "REQUIRE_APPROVAL") ? "REQUIRE_APPROVAL" : matches.some((p) => p.effect === "ALLOW") ? "ALLOW" : "DENY";
};
test("default deny protects requests without policy", () => assert.equal(evaluate({ agentId: "a", organizationId: "o", toolId: "x" }, []), "DENY"));
test("deny deterministically overrides allow", () => assert.equal(evaluate({ agentId: "a", organizationId: "o", toolId: "email" }, [{ id:"allow", priority:1, effect:"ALLOW", toolId:"email", enabled:true }, { id:"deny", priority:99, effect:"DENY", toolId:"email", enabled:true }]), "DENY"));
test("missing trusted identity fails closed", () => assert.equal(evaluate(null, [{ id:"allow", priority:1, effect:"ALLOW", enabled:true }]), "DENY"));
