import "server-only";
import { db } from "@/server/database/client";
import type { CurrentUser } from "@/server/auth/session";

export type ApprovalDecision = "APPROVED" | "REJECTED";

/** Decides one pending approval for an administrator in the request's organization. */
export async function decideApproval(reviewer: CurrentUser, approvalId: string, decision: ApprovalDecision): Promise<boolean> {
  if (reviewer.role !== "ADMIN") return false;
  const approval = await db.approval.findFirst({
    where: { id: approvalId, status: "PENDING", expiresAt: { gt: new Date() }, request: { organizationId: reviewer.organizationId } },
    select: { id: true, requestId: true },
  });
  if (!approval) return false;

  return db.$transaction(async (tx) => {
    const changed = await tx.approval.updateMany({
      where: { id: approval.id, status: "PENDING", expiresAt: { gt: new Date() } },
      data: { status: decision, reviewerId: reviewer.id },
    });
    if (changed.count !== 1) return false;
    await tx.auditEvent.create({
      data: {
        organizationId: reviewer.organizationId,
        requestId: approval.requestId,
        event: `APPROVAL_${decision}`,
        detail: `Decision recorded by ${reviewer.id}`,
        metadata: { approvalId: approval.id, reviewerId: reviewer.id },
      },
    });
    return true;
  });
}
