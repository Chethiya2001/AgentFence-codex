import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { db } from "@/server/database/client";
import { Prisma, type ToolRequest } from "@/server/database/generated/client";
import { evaluatePolicies, type Policy, type TrustedContext } from "@/server/policy-engine";
import { argumentHash, gatewayRequestSchema, normalizeArguments, type GatewayRequest } from "@/server/gateway/contracts";

type Result = { status: number; body: Record<string, unknown> };
type Credential = { agentId: string; organizationId: string; permissions: string[] };

const APPROVAL_TTL_MS = 15 * 60_000;
const hash = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

const tools: Record<GatewayRequest["toolId"], { requiredPermission: string }> = {
  read_internal_document: { requiredPermission: "documents:read" },
  query_customer_database: { requiredPermission: "customers:read" },
  send_external_email: { requiredPermission: "email:send" },
};

async function authenticate(value: string | null): Promise<Credential | null> {
  if (!value?.startsWith("Bearer ")) return null;
  const candidate = hash(value.slice(7));
  const credential = await db.agentCredential.findUnique({ where: { secretHash: candidate }, include: { agent: true } });
  if (!credential || credential.revokedAt || (credential.expiresAt && credential.expiresAt <= new Date())) return null;
  if (credential.agent.status !== "ACTIVE") return null;
  if (!timingSafeEqual(Buffer.from(credential.secretHash), Buffer.from(candidate))) return null;
  return { agentId: credential.agentId, organizationId: credential.agent.organizationId, permissions: credential.agent.permissions };
}
function classification(input: GatewayRequest): TrustedContext["classification"] { return input.toolId === "read_internal_document" ? "PUBLIC" : "CONFIDENTIAL"; }
function destination(input: GatewayRequest): TrustedContext["destination"] { return input.toolId === "send_external_email" ? "EXTERNAL" : "INTERNAL"; }

async function loadPolicies(organizationId: string): Promise<Policy[]> {
  const rows = await db.policy.findMany({ where: { organizationId, enabled: true } });
  return rows.map((p) => ({
    id: p.slug, version: p.version, priority: p.priority, effect: p.effect, name: p.name, enabled: p.enabled,
    toolId: p.toolId ?? undefined, classification: p.classification ?? undefined, destination: p.destination ?? undefined, requiredPermission: p.requiredPermission ?? undefined,
  }));
}

type StoredRequest = ToolRequest & { approval: { id: string; status: "PENDING" | "APPROVED" | "REJECTED"; expiresAt: Date; argumentHash: string } | null };
function serialize(item: StoredRequest) { return { requestId: item.id, decision: item.decision, status: item.status, approvalId: item.approval?.id }; }
const findExisting = (agentId: string, idempotencyKey: string) =>
  db.toolRequest.findUnique({ where: { agentId_idempotencyKey: { agentId, idempotencyKey } }, include: { approval: { select: { id: true, status: true, expiresAt: true, argumentHash: true } } } });

async function evaluateInternal(raw: unknown, authorization: string | null): Promise<Result & { item?: StoredRequest }> {
  const credential = await authenticate(authorization);
  if (!credential) return { status: 401, body: { error: "agent_authentication_failed" } };
  const parsed = gatewayRequestSchema.safeParse(raw);
  if (!parsed.success) return { status: 400, body: { error: "invalid_request", issues: parsed.error.issues } };
  const input = { ...parsed.data, arguments: normalizeArguments(parsed.data.arguments) };

  const previous = await findExisting(credential.agentId, input.idempotencyKey);
  if (previous) return { status: 200, body: serialize(previous), item: previous };

  const context: TrustedContext = { organizationId: credential.organizationId, agentId: credential.agentId, toolId: input.toolId, permissions: credential.permissions, classification: classification(input), destination: destination(input) };
  const hasPermission = credential.permissions.includes(tools[input.toolId].requiredPermission);
  const policy = hasPermission
    ? evaluatePolicies(context, await loadPolicies(credential.organizationId))
    : { decision: "DENY" as const, reason: "Required tool permission is missing.", matchingPolicies: [] };
  const status = policy.decision === "DENY" ? "DENIED" : policy.decision === "REQUIRE_APPROVAL" ? "PENDING_APPROVAL" : "EVALUATED";
  const argumentsDigest = argumentHash(input.arguments);

  try {
    const item = await db.$transaction(async (tx) => {
      const created = await tx.toolRequest.create({
        data: {
          organizationId: credential.organizationId, agentId: credential.agentId, toolId: input.toolId,
          arguments: input.arguments as Prisma.InputJsonValue, argumentHash: argumentsDigest, decision: policy.decision, status,
          reason: policy.reason, idempotencyKey: input.idempotencyKey,
          approval: policy.decision === "REQUIRE_APPROVAL" ? { create: { argumentHash: argumentsDigest, expiresAt: new Date(Date.now() + APPROVAL_TTL_MS) } } : undefined,
        },
        include: { approval: { select: { id: true, status: true, expiresAt: true, argumentHash: true } } },
      });
      await tx.auditEvent.create({
        data: { organizationId: credential.organizationId, event: `POLICY_${policy.decision}`, requestId: created.id, detail: policy.reason, metadata: { toolId: input.toolId, agentId: credential.agentId, policies: policy.matchingPolicies } },
      });
      return created;
    });
    return { status: 200, body: { ...serialize(item), reason: policy.reason, policies: policy.matchingPolicies }, item };
  } catch (error) {
    // Concurrent request with the same idempotency key won the race: return its result.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const existing = await findExisting(credential.agentId, input.idempotencyKey);
      if (existing) return { status: 200, body: serialize(existing), item: existing };
    }
    throw error;
  }
}

export async function evaluate(raw: unknown, authorization: string | null): Promise<Result> {
  const { status, body } = await evaluateInternal(raw, authorization);
  return { status, body };
}

export async function execute(raw: unknown, authorization: string | null): Promise<Result> {
  const evaluation = await evaluateInternal(raw, authorization);
  const item = evaluation.item;
  if (evaluation.status !== 200 || !item) return { status: evaluation.status, body: evaluation.body };
  if (item.decision === "DENY") return { status: 403, body: { ...serialize(item), error: "authorization_denied" } };
  if (item.status === "EXECUTED") return { status: 200, body: { ...serialize(item), result: { status: "already_executed" } } };
  if (item.decision === "REQUIRE_APPROVAL" && (!item.approval || item.approval.status !== "APPROVED" || item.approval.expiresAt <= new Date() || item.approval.argumentHash !== item.argumentHash)) {
    return { status: 202, body: { ...serialize(item), error: "approval_required" } };
  }
  const input = { toolId: item.toolId as GatewayRequest["toolId"], arguments: item.arguments as Record<string, unknown>, idempotencyKey: item.idempotencyKey };
  const claimed = await db.toolRequest.updateMany({ where: { id: item.id, status: item.decision === "ALLOW" ? "EVALUATED" : "PENDING_APPROVAL" }, data: { status: "EXECUTED" } });
  if (claimed.count !== 1) return { status: 409, body: { ...serialize(item), error: "execution_already_claimed" } };
  await db.auditEvent.create({ data: { organizationId: item.organizationId, event: "TOOL_EXECUTED", requestId: item.id, detail: item.toolId } });
  return { status: 200, body: { ...serialize({ ...item, status: "EXECUTED" }), result: adapter(input) } };
}

function adapter(input: GatewayRequest) { if (input.toolId === "read_internal_document") return { document: "Employee handbook", classification: "PUBLIC" }; if (input.toolId === "query_customer_database") return { customers: [{ id: "cust-demo", name: "Demo Customer" }] }; return { queued: true, delivery: "mock-outbox" }; }
