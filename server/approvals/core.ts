export type ApprovalDecision = "APPROVED" | "REJECTED";

export type ReviewerIdentity = {
  id: string;
  organizationId: string;
};

export interface ApprovalsStore {
  decidePendingApproval(input: {
    approvalId: string;
    organizationId: string;
    reviewerId: string;
    decision: ApprovalDecision;
    now: Date;
  }): Promise<boolean>;
}

export function createApprovalsService(store: ApprovalsStore, now = () => new Date()) {
  async function decideApproval(
    reviewer: ReviewerIdentity,
    approvalId: string,
    decision: ApprovalDecision,
  ): Promise<boolean> {
    if (!reviewer.id || !reviewer.organizationId || !approvalId) return false;
    return store.decidePendingApproval({
      approvalId,
      organizationId: reviewer.organizationId,
      reviewerId: reviewer.id,
      decision,
      now: now(),
    });
  }

  return { decideApproval };
}
