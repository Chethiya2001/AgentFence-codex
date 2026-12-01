import assert from "node:assert/strict";
import test from "node:test";
import { createApiSecret, hashApiSecret } from "../server/api-access/secret";
import {
  classifyGatewayRequest,
  createGatewayService,
  IdempotencyConflictError,
  type GatewayStore,
  type StoredApproval,
  type StoredCredential,
  type StoredToolRequest,
} from "../server/gateway/core";
import type { Policy } from "../server/policy-engine";

function createInMemoryGatewayHarness() {
  let currentNow = new Date("2026-11-30T12:00:00.000Z");
  let seq = 1;
  let adapterCalls = 0;

  const credentials = new Map<string, StoredCredential>();
  const policies = new Map<string, Policy[]>();
  const requests = new Map<string, StoredToolRequest>();
  const requestsByIdempotency = new Map<string, StoredToolRequest>();
  const audits: { organizationId: string; event: string; requestId?: string; detail?: string }[] = [];

  const store: GatewayStore = {
    async findCredentialByHash(secretHash) {
      return credentials.get(secretHash) ?? null;
    },
    async findToolRequest(agentId, idempotencyKey) {
      return requestsByIdempotency.get(`${agentId}:${idempotencyKey}`) ?? null;
    },
    async loadEnabledPolicies(organizationId) {
      return (policies.get(organizationId) ?? []).filter((p) => p.enabled);
    },
    async createToolRequestWithAudit(input) {
      const composite = `${input.agentId}:${input.idempotencyKey}`;
      if (requestsByIdempotency.has(composite)) throw new IdempotencyConflictError();
      const id = `req_${seq++}`;
      const approval: StoredApproval | null = input.approvalExpiresAt
        ? {
            id: `apr_${seq++}`,
            status: "PENDING",
            expiresAt: input.approvalExpiresAt,
            argumentHash: input.argumentHash,
          }
        : null;
      const item: StoredToolRequest = {
        id,
        organizationId: input.organizationId,
        agentId: input.agentId,
        toolId: input.toolId,
        arguments: input.arguments,
        argumentHash: input.argumentHash,
        decision: input.decision,
        status: input.status,
        reason: input.reason,
        idempotencyKey: input.idempotencyKey,
        approval,
      };
      requests.set(id, item);
      requestsByIdempotency.set(composite, item);
      audits.push({ organizationId: input.organizationId, event: input.auditEvent, requestId: id, detail: input.reason });
      return item;
    },
    async claimExecutionAndAudit({ requestId, expectedStatus, organizationId, toolId }) {
      const item = requests.get(requestId);
      if (!item || item.status !== expectedStatus) return false;
      item.status = "EXECUTED";
      audits.push({ organizationId, event: "TOOL_EXECUTED", requestId, detail: toolId });
      return true;
    },
    async createAuditEvent(input) {
      audits.push({
        organizationId: input.organizationId,
        event: input.event,
        requestId: input.requestId,
        detail: input.detail,
      });
    },
  };

  const service = createGatewayService(store, {
    now: () => currentNow,
    adapter: (input) => {
      adapterCalls += 1;
      return { executedTool: input.toolId, arguments: input.arguments };
    },
  });

  function registerAgent(opts?: {
    orgId?: string;
    agentId?: string;
    status?: "ACTIVE" | "INACTIVE";
    permissions?: string[];
    revokedAt?: Date | null;
    expiresAt?: Date | null;
  }) {
    const token = createApiSecret();
    const secretHash = hashApiSecret(token);
    const cred: StoredCredential = {
      agentId: opts?.agentId ?? "agent-1",
      secretHash,
      revokedAt: opts?.revokedAt ?? null,
      expiresAt: opts?.expiresAt ?? null,
      agent: {
        organizationId: opts?.orgId ?? "org-1",
        status: opts?.status ?? "ACTIVE",
        permissions: opts?.permissions ?? ["documents:read", "customers:read", "email:send"],
      },
    };
    credentials.set(secretHash, cred);
    return { token, cred };
  }

  return {
    service,
    store,
    policies,
    requests,
    audits,
    registerAgent,
    setNow: (d: Date) => {
      currentNow = d;
    },
    getAdapterCalls: () => adapterCalls,
  };
}

const seedOrgPolicies = (): Policy[] => [
  {
    id: "deny-confidential-external",
    version: 1,
    priority: 100,
    effect: "DENY",
    classification: "CONFIDENTIAL",
    destination: "EXTERNAL",
    enabled: true,
    name: "Block confidential external transfer",
  },
  {
    id: "approval-external-email",
    version: 1,
    priority: 50,
    effect: "REQUIRE_APPROVAL",
    toolId: "send_external_email",
    destination: "EXTERNAL",
    enabled: true,
    name: "Review external email",
  },
  {
    id: "allow-public-docs",
    version: 1,
    priority: 10,
    effect: "ALLOW",
    toolId: "read_internal_document",
    classification: "PUBLIC",
    requiredPermission: "documents:read",
    enabled: true,
    name: "Read public documents",
  },
];

test("authentication rejects missing, invalid, revoked, expired, and inactive credentials with 401 and 0 adapter calls", async () => {
  const h = createInMemoryGatewayHarness();
  const payload = {
    toolId: "read_internal_document",
    arguments: { documentId: "employee-handbook" },
    idempotencyKey: "req-auth-001",
  };

  assert.equal((await h.service.execute(payload, null)).status, 401);
  assert.equal((await h.service.execute(payload, "Basic abc")).status, 401);
  assert.equal((await h.service.execute(payload, "Bearer ")).status, 401);
  assert.equal((await h.service.execute(payload, "Bearer af_live_nonexistent")).status, 401);

  const revoked = h.registerAgent({ revokedAt: new Date("2026-11-30T11:00:00Z") });
  assert.equal((await h.service.execute(payload, `Bearer ${revoked.token}`)).status, 401);

  const expired = h.registerAgent({ expiresAt: new Date("2026-11-30T12:00:00Z") });
  assert.equal((await h.service.execute(payload, `Bearer ${expired.token}`)).status, 401);

  const inactive = h.registerAgent({ status: "INACTIVE" });
  assert.equal((await h.service.execute(payload, `Bearer ${inactive.token}`)).status, 401);

  assert.equal(h.getAdapterCalls(), 0);
});

test("per-tool argument validation rejects malformed tool payloads with 400 and 0 adapter calls", async () => {
  const h = createInMemoryGatewayHarness();
  const { token } = h.registerAgent();
  h.policies.set("org-1", seedOrgPolicies());

  const badDoc = await h.service.execute(
    { toolId: "read_internal_document", arguments: {}, idempotencyKey: "req-valid-001" },
    `Bearer ${token}`,
  );
  assert.equal(badDoc.status, 400);

  const badEmail = await h.service.execute(
    { toolId: "send_external_email", arguments: { to: "not-an-email", subject: "", body: "" }, idempotencyKey: "req-valid-002" },
    `Bearer ${token}`,
  );
  assert.equal(badEmail.status, 400);

  const badIdem = await h.service.execute(
    { toolId: "read_internal_document", arguments: { documentId: "employee-handbook" }, idempotencyKey: "        " },
    `Bearer ${token}`,
  );
  assert.equal(badIdem.status, 400);
  assert.equal(h.getAdapterCalls(), 0);
});

test("conservative classification blocks unknown documents and confidential external emails", () => {
  assert.deepEqual(
    classifyGatewayRequest({
      toolId: "read_internal_document",
      arguments: { documentId: "employee-handbook" },
      idempotencyKey: "req-cls-001",
    }),
    { classification: "PUBLIC", destination: "INTERNAL" },
  );
  assert.deepEqual(
    classifyGatewayRequest({
      toolId: "read_internal_document",
      arguments: { documentId: "executive-salaries" },
      idempotencyKey: "req-cls-002",
    }),
    { classification: "CONFIDENTIAL", destination: "INTERNAL" },
  );
  assert.deepEqual(
    classifyGatewayRequest({
      toolId: "send_external_email",
      arguments: { to: "a@example.com", subject: "Hello", body: "Weekly status" },
      idempotencyKey: "req-cls-003",
    }),
    { classification: "INTERNAL", destination: "EXTERNAL" },
  );
  assert.deepEqual(
    classifyGatewayRequest({
      toolId: "send_external_email",
      arguments: { to: "a@example.com", subject: "Export", body: "Confidential customer list attached" },
      idempotencyKey: "req-cls-004",
    }),
    { classification: "CONFIDENTIAL", destination: "EXTERNAL" },
  );
});

test("allow executes once, idempotent replay returns already_executed, and key mismatch returns 409", async () => {
  const h = createInMemoryGatewayHarness();
  const { token } = h.registerAgent();
  h.policies.set("org-1", seedOrgPolicies());

  const first = await h.service.execute(
    {
      toolId: "read_internal_document",
      arguments: { documentId: "employee-handbook" },
      idempotencyKey: "req-idem-001",
    },
    `Bearer ${token}`,
  );
  assert.equal(first.status, 200);
  assert.equal(first.body.status, "EXECUTED");
  assert.equal(h.getAdapterCalls(), 1);

  const replay = await h.service.execute(
    {
      toolId: "read_internal_document",
      arguments: { documentId: "employee-handbook" },
      idempotencyKey: "req-idem-001",
    },
    `Bearer ${token}`,
  );
  assert.equal(replay.status, 200);
  assert.deepEqual(replay.body.result, { status: "already_executed" });
  assert.equal(h.getAdapterCalls(), 1);

  const differentArgs = await h.service.execute(
    {
      toolId: "read_internal_document",
      arguments: { documentId: "public-faq" },
      idempotencyKey: "req-idem-001",
    },
    `Bearer ${token}`,
  );
  assert.equal(differentArgs.status, 409);
  assert.equal(differentArgs.body.error, "idempotency_key_mismatch");

  const differentTool = await h.service.execute(
    {
      toolId: "query_customer_database",
      arguments: { customerId: "cust-1" },
      idempotencyKey: "req-idem-001",
    },
    `Bearer ${token}`,
  );
  assert.equal(differentTool.status, 409);
  assert.equal(differentTool.body.error, "idempotency_key_mismatch");
  assert.equal(h.getAdapterCalls(), 1);
});

test("approval lifecycle enforces pending (202), rejected (403), expired (403), digest mismatch (409), and single execution", async () => {
  const h = createInMemoryGatewayHarness();
  const { token } = h.registerAgent();
  h.policies.set("org-1", seedOrgPolicies());

  const emailReq = {
    toolId: "send_external_email",
    arguments: { to: "partner@example.com", subject: "Meeting", body: "See you at 3pm" },
    idempotencyKey: "req-apr-001",
  };

  // Pending -> 202
  const pending = await h.service.execute(emailReq, `Bearer ${token}`);
  assert.equal(pending.status, 202);
  assert.equal(pending.body.error, "approval_required");
  assert.equal(h.getAdapterCalls(), 0);

  const stored = h.requests.get(String(pending.body.requestId))!;
  assert.ok(stored.approval);

  // Rejected -> 403
  stored.approval.status = "REJECTED";
  const rejected = await h.service.execute(emailReq, `Bearer ${token}`);
  assert.equal(rejected.status, 403);
  assert.equal(rejected.body.error, "approval_rejected");
  assert.equal(h.getAdapterCalls(), 0);

  // Expired -> 403
  stored.approval.status = "APPROVED";
  h.setNow(new Date("2026-11-30T12:20:00.000Z"));
  const expired = await h.service.execute(emailReq, `Bearer ${token}`);
  assert.equal(expired.status, 403);
  assert.equal(expired.body.error, "approval_expired");
  assert.equal(h.getAdapterCalls(), 0);

  // Argument hash mismatch -> 409
  h.setNow(new Date("2026-11-30T12:05:00.000Z"));
  stored.approval.argumentHash = "tampered-hash";
  const tampered = await h.service.execute(emailReq, `Bearer ${token}`);
  assert.equal(tampered.status, 409);
  assert.equal(tampered.body.error, "approval_argument_mismatch");
  assert.equal(h.getAdapterCalls(), 0);

  // Valid approved request executes with normalized arguments once
  stored.approval.argumentHash = stored.argumentHash;
  const [execA, execB] = await Promise.all([
    h.service.execute(
      {
        ...emailReq,
        arguments: { body: "See you at 3pm", to: "partner@example.com", subject: "Meeting" },
      },
      `Bearer ${token}`,
    ),
    h.service.execute(emailReq, `Bearer ${token}`),
  ]);
  const statuses = [execA.status, execB.status].sort();
  assert.equal(h.getAdapterCalls(), 1);
  assert.ok(statuses.includes(200));
});

test("TOCTOU: revoking permission or adding a DENY policy after approval blocks execution with 403", async () => {
  const h = createInMemoryGatewayHarness();
  const { token, cred } = h.registerAgent();
  h.policies.set("org-1", seedOrgPolicies());

  const req = {
    toolId: "send_external_email",
    arguments: { to: "partner@example.com", subject: "Update", body: "Project status" },
    idempotencyKey: "req-toctou-001",
  };
  const pending = await h.service.execute(req, `Bearer ${token}`);
  assert.equal(pending.status, 202);
  const stored = h.requests.get(String(pending.body.requestId))!;
  stored.approval!.status = "APPROVED";

  // Permission revoked after approval
  cred.agent.permissions = ["documents:read"];
  const deniedPerm = await h.service.execute(req, `Bearer ${token}`);
  assert.equal(deniedPerm.status, 403);
  assert.equal(deniedPerm.body.error, "authorization_denied");
  assert.equal(h.getAdapterCalls(), 0);

  // Restore permission, but add an explicit DENY policy
  cred.agent.permissions = ["email:send"];
  h.policies.set("org-1", [
    ...seedOrgPolicies(),
    {
      id: "emergency-freeze",
      version: 1,
      priority: 200,
      effect: "DENY",
      toolId: "send_external_email",
      enabled: true,
      name: "Emergency email freeze",
    },
  ]);
  const deniedPolicy = await h.service.execute(req, `Bearer ${token}`);
  assert.equal(deniedPolicy.status, 403);
  assert.equal(deniedPolicy.body.error, "authorization_denied");
  assert.equal(h.getAdapterCalls(), 0);
  assert.ok(h.audits.some((a) => a.event === "EXECUTION_BLOCKED_ON_RECHECK"));
});
