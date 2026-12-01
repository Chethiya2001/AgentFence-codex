import "server-only";
import { db } from "@/server/database/client";
import type { CurrentUser } from "@/server/auth/session";

type Result = { ok: true } | { ok: false; error: string };

export async function setAgentStatus(
  actor: CurrentUser,
  agentId: string,
  status: "ACTIVE" | "INACTIVE",
): Promise<Result> {
  return db.$transaction(async (tx) => {
    const agent = await tx.agent.findFirst({
      where: { id: agentId, organizationId: actor.organizationId },
      select: { id: true, name: true, status: true },
    });
    if (!agent) return { ok: false, error: "Agent not found." };
    if (agent.status === status) return { ok: true };

    await tx.agent.update({ where: { id: agent.id }, data: { status } });
    await tx.auditEvent.create({
      data: {
        organizationId: actor.organizationId,
        event: "AGENT_STATUS_CHANGED",
        detail: `Set ${agent.name} status to ${status}`,
        metadata: { actorId: actor.id, agentId: agent.id, status },
      },
    });
    return { ok: true };
  });
}

export async function updateAgentPermissions(
  actor: CurrentUser,
  agentId: string,
  permissions: string[],
): Promise<Result> {
  const uniquePermissions = Array.from(new Set(permissions)).sort();
  return db.$transaction(async (tx) => {
    const agent = await tx.agent.findFirst({
      where: { id: agentId, organizationId: actor.organizationId },
      select: { id: true, name: true },
    });
    if (!agent) return { ok: false, error: "Agent not found." };

    await tx.agent.update({
      where: { id: agent.id },
      data: { permissions: uniquePermissions },
    });
    await tx.auditEvent.create({
      data: {
        organizationId: actor.organizationId,
        event: "AGENT_PERMISSIONS_UPDATED",
        detail: `Updated permissions for ${agent.name}: ${uniquePermissions.join(", ") || "none"}`,
        metadata: { actorId: actor.id, agentId: agent.id, permissions: uniquePermissions },
      },
    });
    return { ok: true };
  });
}
