import "server-only";
import { db } from "@/server/database/client";
import { Prisma } from "@/server/database/generated/client";
import type { CurrentUser } from "@/server/auth/session";
import type { Decision } from "@/server/policy-engine";

export type CreatePolicyInput = {
  slug: string;
  name: string;
  effect: Decision;
  priority: number;
  toolId?: string;
  classification?: "PUBLIC" | "INTERNAL" | "CONFIDENTIAL";
  destination?: "INTERNAL" | "EXTERNAL";
  requiredPermission?: string;
};

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

export async function createPolicy(actor: CurrentUser, input: CreatePolicyInput): Promise<Result> {
  try {
    await db.$transaction(async (tx) => {
      const policy = await tx.policy.create({
        data: {
          organizationId: actor.organizationId,
          slug: input.slug,
          name: input.name,
          effect: input.effect,
          priority: input.priority,
          toolId: input.toolId || null,
          classification: input.classification || null,
          destination: input.destination || null,
          requiredPermission: input.requiredPermission || null,
          enabled: true,
        },
      });
      await tx.auditEvent.create({
        data: {
          organizationId: actor.organizationId,
          event: "POLICY_CREATED",
          detail: `Created policy ${policy.slug} (${policy.effect})`,
          metadata: { actorId: actor.id, policyId: policy.id, slug: policy.slug, effect: policy.effect },
        },
      });
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, error: "A policy with this slug already exists in your workspace." };
    }
    throw error;
  }
}

export async function togglePolicy(actor: CurrentUser, policyId: string): Promise<Result> {
  return db.$transaction(async (tx) => {
    const existing = await tx.policy.findFirst({
      where: { id: policyId, organizationId: actor.organizationId },
      select: { id: true, slug: true, enabled: true, version: true },
    });
    if (!existing) return { ok: false, error: "Policy not found." };
    const nextEnabled = !existing.enabled;
    await tx.policy.update({
      where: { id: existing.id },
      data: { enabled: nextEnabled, version: existing.version + 1 },
    });
    await tx.auditEvent.create({
      data: {
        organizationId: actor.organizationId,
        event: "POLICY_UPDATED",
        detail: `${nextEnabled ? "Enabled" : "Disabled"} policy ${existing.slug} (v${existing.version + 1})`,
        metadata: { actorId: actor.id, policyId: existing.id, enabled: nextEnabled },
      },
    });
    return { ok: true };
  });
}

export async function deletePolicy(actor: CurrentUser, policyId: string): Promise<Result> {
  return db.$transaction(async (tx) => {
    const existing = await tx.policy.findFirst({
      where: { id: policyId, organizationId: actor.organizationId },
      select: { id: true, slug: true },
    });
    if (!existing) return { ok: false, error: "Policy not found." };
    await tx.policy.delete({ where: { id: existing.id } });
    await tx.auditEvent.create({
      data: {
        organizationId: actor.organizationId,
        event: "POLICY_DELETED",
        detail: `Deleted policy ${existing.slug}`,
        metadata: { actorId: actor.id, policyId: existing.id, slug: existing.slug },
      },
    });
    return { ok: true };
  });
}
