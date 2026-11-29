export type Decision = "ALLOW" | "DENY" | "REQUIRE_APPROVAL";

export type TrustedContext = {
  organizationId: string;
  agentId: string;
  toolId: string;
  permissions: string[];
  classification: "PUBLIC" | "INTERNAL" | "CONFIDENTIAL";
  destination?: "INTERNAL" | "EXTERNAL";
};

export type Policy = {
  id: string;
  version: number;
  priority: number;
  effect: Decision;
  toolId?: string;
  classification?: TrustedContext["classification"];
  destination?: TrustedContext["destination"];
  requiredPermission?: string;
  enabled: boolean;
  name: string;
};

export type PolicyResult = { decision: Decision; reason: string; matchingPolicies: Pick<Policy, "id" | "version" | "name">[] };

/** Pure, deterministic, fail-closed authorization evaluator. */
export function evaluatePolicies(context: TrustedContext | null, policies: Policy[]): PolicyResult {
  if (!context?.organizationId || !context.agentId || !context.toolId) {
    return { decision: "DENY", reason: "Trusted identity context is incomplete.", matchingPolicies: [] };
  }
  const matches = policies
    .filter((p) => p.enabled && (!p.toolId || p.toolId === context.toolId) &&
      (!p.classification || p.classification === context.classification) &&
      (!p.destination || p.destination === context.destination) &&
      (!p.requiredPermission || context.permissions.includes(p.requiredPermission)))
    .sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
  const summary = matches.map(({ id, version, name }) => ({ id, version, name }));
  if (matches.some((p) => p.effect === "DENY")) return { decision: "DENY", reason: "A matching deny policy takes precedence.", matchingPolicies: summary };
  if (matches.some((p) => p.effect === "REQUIRE_APPROVAL")) return { decision: "REQUIRE_APPROVAL", reason: "A matching policy requires reviewer approval.", matchingPolicies: summary };
  if (matches.some((p) => p.effect === "ALLOW")) return { decision: "ALLOW", reason: "A matching allow policy authorizes this request.", matchingPolicies: summary };
  return { decision: "DENY", reason: "No matching allow policy exists (default deny).", matchingPolicies: summary };
}
