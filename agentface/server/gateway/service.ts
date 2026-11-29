import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { evaluatePolicies, type Decision, type Policy, type TrustedContext } from "@/server/policy-engine";

const requestSchema = z.object({ toolId: z.enum(["read_internal_document", "query_customer_database", "send_external_email"]), arguments: z.record(z.string(), z.unknown()), idempotencyKey: z.string().min(8).max(128) });
export type GatewayRequest = z.infer<typeof requestSchema>;
type Credential = { agentId: string; organizationId: string; secretHash: string; revoked?: boolean; expiresAt?: Date };
type StoredRequest = { id: string; input: GatewayRequest; argsHash: string; decision: Decision; status: "EVALUATED" | "PENDING_APPROVAL" | "EXECUTED" | "DENIED"; approvalId?: string };

const hash = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const stable = (value: unknown): unknown => Array.isArray(value) ? value.map(stable) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, stable(v)])) : value;
export const normalizeArguments = (args: Record<string, unknown>) => stable(args) as Record<string, unknown>;

const demoSecret = "af_demo_7ZrGm5CUhQpVYx9F";
const credentials: Credential[] = [{ agentId: "agent-research", organizationId: "org-acme", secretHash: hash(demoSecret) }];
const permissions: Record<string, string[]> = { "agent-research": ["documents:read", "customers:read", "email:send"] };
const policies: Policy[] = [
  { id: "deny-confidential-external", version: 1, priority: 100, effect: "DENY", classification: "CONFIDENTIAL", destination: "EXTERNAL", enabled: true, name: "Block confidential external transfer" },
  { id: "approval-external-email", version: 1, priority: 50, effect: "REQUIRE_APPROVAL", toolId: "send_external_email", destination: "EXTERNAL", enabled: true, name: "Review external email" },
  { id: "allow-public-docs", version: 1, priority: 10, effect: "ALLOW", toolId: "read_internal_document", classification: "PUBLIC", requiredPermission: "documents:read", enabled: true, name: "Read public documents" },
  { id: "allow-customer-read", version: 1, priority: 10, effect: "ALLOW", toolId: "query_customer_database", classification: "CONFIDENTIAL", requiredPermission: "customers:read", enabled: true, name: "Read customer records" },
];
const requests = new Map<string, StoredRequest>();
const idempotency = new Map<string, string>();
const audits: { at: string; event: string; requestId?: string; detail: string }[] = [];
const approvals = new Map<string, { requestId: string; argsHash: string; expiresAt: Date; status: "PENDING" | "APPROVED" | "REJECTED" }>();
export const demo = { secret: demoSecret, audits, requests, approvals };

function authenticate(value: string | null): Credential | null {
  if (!value?.startsWith("Bearer ")) return null;
  const candidate = hash(value.slice(7));
  return credentials.find((c) => !c.revoked && (!c.expiresAt || c.expiresAt > new Date()) && timingSafeEqual(Buffer.from(c.secretHash), Buffer.from(candidate))) ?? null;
}
function classification(input: GatewayRequest): TrustedContext["classification"] { return input.toolId === "read_internal_document" ? "PUBLIC" : "CONFIDENTIAL"; }
function destination(input: GatewayRequest): TrustedContext["destination"] { return input.toolId === "send_external_email" ? "EXTERNAL" : "INTERNAL"; }

export function evaluate(raw: unknown, authorization: string | null) {
  const credential = authenticate(authorization);
  if (!credential) return { status: 401, body: { error: "agent_authentication_failed" } };
  const parsed = requestSchema.safeParse(raw);
  if (!parsed.success) return { status: 400, body: { error: "invalid_request", issues: parsed.error.issues } };
  const input = { ...parsed.data, arguments: normalizeArguments(parsed.data.arguments) };
  const previous = idempotency.get(`${credential.agentId}:${input.idempotencyKey}`);
  if (previous) { const item = requests.get(previous)!; return { status: 200, body: serialize(item) }; }
  const context: TrustedContext = { organizationId: credential.organizationId, agentId: credential.agentId, toolId: input.toolId, permissions: permissions[credential.agentId] ?? [], classification: classification(input), destination: destination(input) };
  const policy = evaluatePolicies(context, policies);
  const item: StoredRequest = { id: randomUUID(), input, argsHash: hash(input.arguments), decision: policy.decision, status: policy.decision === "DENY" ? "DENIED" : policy.decision === "REQUIRE_APPROVAL" ? "PENDING_APPROVAL" : "EVALUATED" };
  if (item.decision === "REQUIRE_APPROVAL") { item.approvalId = randomUUID(); approvals.set(item.approvalId, { requestId: item.id, argsHash: item.argsHash, expiresAt: new Date(Date.now() + 15 * 60_000), status: "PENDING" }); }
  requests.set(item.id, item); idempotency.set(`${credential.agentId}:${input.idempotencyKey}`, item.id); audits.push({ at: new Date().toISOString(), event: `POLICY_${item.decision}`, requestId: item.id, detail: policy.reason });
  return { status: 200, body: { ...serialize(item), reason: policy.reason, policies: policy.matchingPolicies } };
}
function serialize(item: StoredRequest) { return { requestId: item.id, decision: item.decision, status: item.status, approvalId: item.approvalId }; }
export function execute(raw: unknown, authorization: string | null) {
  const evaluation = evaluate(raw, authorization); if (evaluation.status !== 200) return evaluation;
  const id = (evaluation.body as { requestId: string }).requestId; const item = requests.get(id)!;
  if (item.decision === "DENY") return { status: 403, body: { ...serialize(item), error: "authorization_denied" } };
  if (item.decision === "REQUIRE_APPROVAL") return { status: 202, body: { ...serialize(item), error: "approval_required" } };
  item.status = "EXECUTED"; audits.push({ at: new Date().toISOString(), event: "TOOL_EXECUTED", requestId: id, detail: item.input.toolId });
  return { status: 200, body: { ...serialize(item), result: adapter(item.input) } };
}
function adapter(input: GatewayRequest) { if (input.toolId === "read_internal_document") return { document: "Employee handbook", classification: "PUBLIC" }; if (input.toolId === "query_customer_database") return { customers: [{ id: "cust-demo", name: "Demo Customer" }] }; return { queued: true, delivery: "mock-outbox" }; }
