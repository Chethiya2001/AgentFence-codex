import "server-only";
import { db } from "@/server/database/client";
import type { CurrentUser } from "@/server/auth/session";
import { createApprovalsService, type ApprovalDecision, type ApprovalsStore } from "@/server/approvals/core";

export type { ApprovalDecision };

const prismaApprovalsStore: ApprovalsStore = {
  async decidePendingApproval({ approvalId, organizationId, reviewerId, decision, now }) {
    const approval = await db.approval.findFirst({
      where: {
        id: approvalId,
        status: "PENDING",
        expiresAt: { gt: now },
        request: { organizationId },
      },
      select: { id: true, requestId: true },
    });
    if (!approval) return false;

    return db.$transaction(async (tx) => {
      const changed = await tx.approval.updateMany({
        where: { id: approval.id, status: "PENDING", expiresAt: { gt: now } },
        data: { status: decision, reviewerId },
      });
      if (changed.count !== 1) return false;

      if (decision === "REJECTED") {
        await tx.toolRequest.updateMany({
          where: { id: approval.requestId, status: "PENDING_APPROVAL" },
          data: { status: "DENIED" },
        });
      }

      await tx.auditEvent.create({
        data: {
          organizationId,
          requestId: approval.requestId,
          event: `APPROVAL_${decision}`,
          detail: `Decision recorded by ${reviewerId}`,
          metadata: { approvalId: approval.id, reviewerId },
        },
      });
      return true;
    });
  },
};

const approvalsService = createApprovalsService(prismaApprovalsStore);

/** Decides one pending approval for a signed-in user in the request's organization. */
export async function decideApproval(
  reviewer: CurrentUser,
  approvalId: string,
  decision: ApprovalDecision,
): Promise<boolean> {
  return approvalsService.decideApproval(reviewer, approvalId, decision);
}
