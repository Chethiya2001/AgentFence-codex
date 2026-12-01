import { timingSafeEqual } from "node:crypto";
import { hashApiSecret } from "@/server/api-access/secret";
import { evaluatePolicies, type Decision, type Policy, type TrustedContext } from "@/server/policy-engine";
import {
  TOOL_DEFINITIONS,
  argumentHash,
  gatewayRequestSchema,
  normalizeArguments,
  type GatewayRequest,
  type ToolId,
} from "@/server/gateway/contracts";

export type GatewayResult = { status: number; body: Record<string, unknown> };

export type StoredApproval = {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  expiresAt: Date;
  argumentHash: string;
};

export type StoredToolRequest = {
  id: string;
  organizationId: string;
  agentId: string;
  toolId: string;
  arguments: unknown;
  argumentHash: string;
  decision: Decision;
  status: "EVALUATED" | "PENDING_APPROVAL" | "EXECUTED" | "DENIED";
  reason: string | null;
  idempotencyKey: string;
  approval: StoredApproval | null;
};

export type StoredCredential = {
  agentId: string;
  secretHash: string;
  revokedAt: Date | null;
  expiresAt: Date | null;
  agent: {
    organizationId: string;
    status: "ACTIVE" | "INACTIVE";
    permissions: string[];
  };
};

export class IdempotencyConflictError extends Error {
  constructor() {
    super("Duplicate idempotency key.");
  }
}

export interface GatewayStore {
  findCredentialByHash(secretHash: string): Promise<StoredCredential | null>;
  findToolRequest(agentId: string, idempotencyKey: string): Promise<StoredToolRequest | null>;
  loadEnabledPolicies(organizationId: string): Promise<Policy[]>;
  createToolRequestWithAudit(input: {
    organizationId: string;
    agentId: string;
    toolId: ToolId;
    arguments: Record<string, unknown>;
    argumentHash: string;
    decision: Decision;
    status: StoredToolRequest["status"];
    reason: string;
    idempotencyKey: string;
    approvalExpiresAt?: Date;
    auditEvent: string;
    auditMetadata: Record<string, unknown>;
  }): Promise<StoredToolRequest>;
  claimExecutionAndAudit(input: {
    requestId: string;
    expectedStatus: "EVALUATED" | "PENDING_APPROVAL";
    organizationId: string;
    toolId: string;
  }): Promise<boolean>;
  createAuditEvent(input: {
    organizationId: string;
    event: string;
    requestId?: string;
    detail?: string;
    metadata?: Record<string, unknown>;
  }): Promise<void>;
}

const APPROVAL_TTL_MS = 15 * 60_000;

const PUBLIC_DOCUMENT_IDS = new Set(["employee-handbook", "public-faq", "company-handbook"]);
const INTERNAL_DOCUMENT_IDS = new Set(["engineering-runbook", "onboarding-guide", "security-policy"]);
const CONFIDENTIAL_PATTERN = /\b(confidential|secret|ssn|social security|password|api[_ -]?key|af_live_|af_demo_|customer[_ -]?list|payroll|credit[_ -]?card)\b/i;

type AuthenticatedAgent = {
  agentId: string;
  organizationId: string;
  permissions: string[];
};

export function classifyGatewayRequest(input: GatewayRequest): {
  classification: TrustedContext["classification"];
  destination: TrustedContext["destination"];
} {
  if (input.toolId === "read_internal_document") {
    const docId = typeof input.arguments.documentId === "string" ? input.arguments.documentId.trim().toLowerCase() : "";
    if (PUBLIC_DOCUMENT_IDS.has(docId)) {
      return { classification: "PUBLIC", destination: "INTERNAL" };
    }
    if (INTERNAL_DOCUMENT_IDS.has(docId)) {
      return { classification: "INTERNAL", destination: "INTERNAL" };
    }
    // Unknown document IDs fail conservatively rather than silently defaulting to PUBLIC.
    return { classification: "CONFIDENTIAL", destination: "INTERNAL" };
  }

  if (input.toolId === "query_customer_database") {
    return { classification: "CONFIDENTIAL", destination: "INTERNAL" };
  }

  const subject = typeof input.arguments.subject === "string" ? input.arguments.subject : "";
  const body = typeof input.arguments.body === "string" ? input.arguments.body : "";
  const isConfidential = CONFIDENTIAL_PATTERN.test(subject) || CONFIDENTIAL_PATTERN.test(body);
  return {
    classification: isConfidential ? "CONFIDENTIAL" : "INTERNAL",
    destination: "EXTERNAL",
  };
}

function constantTimeHashMatch(expectedHex: string, candidateHex: string): boolean {
  const left = Buffer.from(expectedHex, "utf8");
  const right = Buffer.from(candidateHex, "utf8");
  return left.length === right.length && timingSafeEqual(left, right);
}

function serialize(item: StoredToolRequest) {
  return {
    requestId: item.id,
    decision: item.decision,
    status: item.status,
    approvalId: item.approval?.id,
  };
}

function runMockAdapter(input: GatewayRequest) {
  if (input.toolId === "read_internal_document") {
    const documentId = String(input.arguments.documentId ?? "employee-handbook");
    return {
      documentId,
      document: documentId === "employee-handbook" ? "Employee handbook" : `Mock document (${documentId})`,
      classification: PUBLIC_DOCUMENT_IDS.has(documentId.toLowerCase()) ? "PUBLIC" : "RESTRICTED",
    };
  }
  if (input.toolId === "query_customer_database") {
    return {
      customers: [{ id: String(input.arguments.customerId ?? "cust-demo"), name: "Demo Customer" }],
      query: input.arguments.query ?? null,
    };
  }
  return {
    queued: true,
    delivery: "mock-outbox",
    to: input.arguments.to,
    subject: input.arguments.subject,
  };
}

export function createGatewayService(
  store: GatewayStore,
  options?: { now?: () => Date; adapter?: (input: GatewayRequest) => Record<string, unknown> },
) {
  const now = options?.now ?? (() => new Date());
  const invokeAdapter = options?.adapter ?? runMockAdapter;

  async function authenticate(authorization: string | null): Promise<AuthenticatedAgent | null> {
    if (!authorization?.startsWith("Bearer ")) return null;
    const rawToken = authorization.slice(7).trim();
    if (!rawToken) return null;
    const candidateHash = hashApiSecret(rawToken);
    const credential = await store.findCredentialByHash(candidateHash);
    if (!credential) return null;
    if (credential.revokedAt || (credential.expiresAt && credential.expiresAt <= now())) return null;
    if (credential.agent.status !== "ACTIVE") return null;
    if (!constantTimeHashMatch(credential.secretHash, candidateHash)) return null;
    return {
      agentId: credential.agentId,
      organizationId: credential.agent.organizationId,
      permissions: credential.agent.permissions,
    };
  }

  function evaluateAuthorization(
    credential: AuthenticatedAgent,
    input: GatewayRequest,
    policies: Policy[],
  ) {
    const { classification, destination } = classifyGatewayRequest(input);
    const context: TrustedContext = {
      organizationId: credential.organizationId,
      agentId: credential.agentId,
      toolId: input.toolId,
      permissions: credential.permissions,
      classification,
      destination,
    };
    const requiredPermission = TOOL_DEFINITIONS[input.toolId].requiredPermission;
    if (!credential.permissions.includes(requiredPermission)) {
      return {
        decision: "DENY" as const,
        reason: "Required tool permission is missing.",
        matchingPolicies: [] as Policy[],
        classification,
        destination,
      };
    }
    const evaluated = evaluatePolicies(context, policies);
    return { ...evaluated, classification, destination };
  }

  async function evaluateInternal(
    raw: unknown,
    authorization: string | null,
  ): Promise<GatewayResult & { item?: StoredToolRequest; credential?: AuthenticatedAgent; wasExisting?: boolean }> {
    const credential = await authenticate(authorization);
    if (!credential) return { status: 401, body: { error: "agent_authentication_failed" } };

    const parsed = gatewayRequestSchema.safeParse(raw);
    if (!parsed.success) return { status: 400, body: { error: "invalid_request", issues: parsed.error.issues } };

    const input: GatewayRequest = {
      ...parsed.data,
      arguments: normalizeArguments(parsed.data.arguments),
    };
    const digest = argumentHash(input.arguments);

    const previous = await store.findToolRequest(credential.agentId, input.idempotencyKey);
    if (previous) {
      if (previous.toolId !== input.toolId || previous.argumentHash !== digest) {
        return {
          status: 409,
          body: { error: "idempotency_key_mismatch", requestId: previous.id },
        };
      }
      return { status: 200, body: serialize(previous), item: previous, credential, wasExisting: true };
    }

    const policies = await store.loadEnabledPolicies(credential.organizationId);
    const policy = evaluateAuthorization(credential, input, policies);
    const status: StoredToolRequest["status"] =
      policy.decision === "DENY"
        ? "DENIED"
        : policy.decision === "REQUIRE_APPROVAL"
          ? "PENDING_APPROVAL"
          : "EVALUATED";

    try {
      const item = await store.createToolRequestWithAudit({
        organizationId: credential.organizationId,
        agentId: credential.agentId,
        toolId: input.toolId,
        arguments: input.arguments,
        argumentHash: digest,
        decision: policy.decision,
        status,
        reason: policy.reason,
        idempotencyKey: input.idempotencyKey,
        approvalExpiresAt: policy.decision === "REQUIRE_APPROVAL" ? new Date(now().getTime() + APPROVAL_TTL_MS) : undefined,
        auditEvent: `POLICY_${policy.decision}`,
        auditMetadata: {
          toolId: input.toolId,
          agentId: credential.agentId,
          classification: policy.classification,
          destination: policy.destination,
          policies: policy.matchingPolicies,
        },
      });
      return {
        status: 200,
        body: { ...serialize(item), reason: policy.reason, policies: policy.matchingPolicies },
        item,
        credential,
        wasExisting: false,
      };
    } catch (error) {
      if (error instanceof IdempotencyConflictError) {
        const existing = await store.findToolRequest(credential.agentId, input.idempotencyKey);
        if (existing) {
          if (existing.toolId !== input.toolId || existing.argumentHash !== digest) {
            return {
              status: 409,
              body: { error: "idempotency_key_mismatch", requestId: existing.id },
            };
          }
          return { status: 200, body: serialize(existing), item: existing, credential, wasExisting: true };
        }
      }
      throw error;
    }
  }

  async function evaluate(raw: unknown, authorization: string | null): Promise<GatewayResult> {
    const { status, body } = await evaluateInternal(raw, authorization);
    return { status, body };
  }

  async function execute(raw: unknown, authorization: string | null): Promise<GatewayResult> {
    const evaluation = await evaluateInternal(raw, authorization);
    const item = evaluation.item;
    const credential = evaluation.credential;
    if (evaluation.status !== 200 || !item || !credential) {
      return { status: evaluation.status, body: evaluation.body };
    }
    if (item.decision === "DENY" || item.status === "DENIED") {
      return { status: 403, body: { ...serialize(item), error: "authorization_denied" } };
    }
    if (item.status === "EXECUTED") {
      return { status: 200, body: { ...serialize(item), result: { status: "already_executed" } } };
    }

    const input: GatewayRequest = {
      toolId: item.toolId as ToolId,
      arguments: item.arguments as Record<string, unknown>,
      idempotencyKey: item.idempotencyKey,
    };

    if (item.decision === "REQUIRE_APPROVAL") {
      if (!item.approval) {
        return { status: 403, body: { ...serialize(item), error: "approval_missing" } };
      }
      if (item.approval.status === "REJECTED") {
        return { status: 403, body: { ...serialize(item), error: "approval_rejected" } };
      }
      if (item.approval.expiresAt <= now()) {
        return { status: 403, body: { ...serialize(item), error: "approval_expired" } };
      }
      if (item.approval.status !== "APPROVED") {
        return { status: 202, body: { ...serialize(item), error: "approval_required" } };
      }
      if (item.approval.argumentHash !== item.argumentHash) {
        return { status: 409, body: { ...serialize(item), error: "approval_argument_mismatch" } };
      }
    }

    // Re-check current permissions & active policies when replaying an earlier evaluation (TOCTOU protection).
    if (evaluation.wasExisting) {
      const currentPolicies = await store.loadEnabledPolicies(credential.organizationId);
      const recheck = evaluateAuthorization(credential, input, currentPolicies);
      if (recheck.decision === "DENY") {
        await store.createAuditEvent({
          organizationId: item.organizationId,
          event: "EXECUTION_BLOCKED_ON_RECHECK",
          requestId: item.id,
          detail: recheck.reason,
          metadata: { toolId: item.toolId, agentId: item.agentId },
        });
        return { status: 403, body: { ...serialize(item), error: "authorization_denied", reason: recheck.reason } };
      }
    }

    const claimed = await store.claimExecutionAndAudit({
      requestId: item.id,
      expectedStatus: item.decision === "ALLOW" ? "EVALUATED" : "PENDING_APPROVAL",
      organizationId: item.organizationId,
      toolId: item.toolId,
    });
    if (!claimed) {
      return { status: 409, body: { ...serialize(item), error: "execution_already_claimed" } };
    }

    return {
      status: 200,
      body: { ...serialize({ ...item, status: "EXECUTED" }), result: invokeAdapter(input) },
    };
  }

  return { evaluate, execute };
}
