import "server-only";
import { db } from "@/server/database/client";
import { Prisma } from "@/server/database/generated/client";
import type { Policy } from "@/server/policy-engine";
import { createGatewayService, IdempotencyConflictError, type GatewayStore } from "@/server/gateway/core";

const requestInclude = {
  approval: {
    select: { id: true, status: true, expiresAt: true, argumentHash: true },
  },
} as const;

const prismaGatewayStore: GatewayStore = {
  findCredentialByHash(secretHash) {
    return db.agentCredential.findUnique({
      where: { secretHash },
      select: {
        agentId: true,
        secretHash: true,
        revokedAt: true,
        expiresAt: true,
        agent: {
          select: { organizationId: true, status: true, permissions: true },
        },
      },
    });
  },
  findToolRequest(agentId, idempotencyKey) {
    return db.toolRequest.findUnique({
      where: { agentId_idempotencyKey: { agentId, idempotencyKey } },
      include: requestInclude,
    });
  },
  async loadEnabledPolicies(organizationId): Promise<Policy[]> {
    const rows = await db.policy.findMany({ where: { organizationId, enabled: true } });
    return rows.map((p) => ({
      id: p.slug,
      version: p.version,
      priority: p.priority,
      effect: p.effect,
      name: p.name,
      enabled: p.enabled,
      toolId: p.toolId ?? undefined,
      classification: p.classification ?? undefined,
      destination: p.destination ?? undefined,
      requiredPermission: p.requiredPermission ?? undefined,
    }));
  },
  async createToolRequestWithAudit(input) {
    try {
      return await db.$transaction(async (tx) => {
        const created = await tx.toolRequest.create({
          data: {
            organizationId: input.organizationId,
            agentId: input.agentId,
            toolId: input.toolId,
            arguments: input.arguments as Prisma.InputJsonValue,
            argumentHash: input.argumentHash,
            decision: input.decision,
            status: input.status,
            reason: input.reason,
            idempotencyKey: input.idempotencyKey,
            approval: input.approvalExpiresAt
              ? { create: { argumentHash: input.argumentHash, expiresAt: input.approvalExpiresAt } }
              : undefined,
          },
          include: requestInclude,
        });
        await tx.auditEvent.create({
          data: {
            organizationId: input.organizationId,
            event: input.auditEvent,
            requestId: created.id,
            detail: input.reason,
            metadata: input.auditMetadata as Prisma.InputJsonValue,
          },
        });
        return created;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new IdempotencyConflictError();
      }
      throw error;
    }
  },
  async claimExecutionAndAudit({ requestId, expectedStatus, organizationId, toolId }) {
    return db.$transaction(async (tx) => {
      const claimed = await tx.toolRequest.updateMany({
        where: { id: requestId, status: expectedStatus },
        data: { status: "EXECUTED" },
      });
      if (claimed.count !== 1) return false;
      await tx.auditEvent.create({
        data: { organizationId, event: "TOOL_EXECUTED", requestId, detail: toolId },
      });
      return true;
    });
  },
  async createAuditEvent({ organizationId, event, requestId, detail, metadata }) {
    await db.auditEvent.create({
      data: {
        organizationId,
        event,
        requestId,
        detail,
        metadata: metadata as Prisma.InputJsonValue | undefined,
      },
    });
  },
};

const gateway = createGatewayService(prismaGatewayStore);

export const evaluate = gateway.evaluate;
export const execute = gateway.execute;
