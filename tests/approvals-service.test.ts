import assert from "node:assert/strict";
import test from "node:test";
import { createApprovalsService, type ApprovalsStore } from "../server/approvals/core";

function createApprovalsHarness() {
  const now = new Date("2026-11-30T12:00:00.000Z");
  const approvals = new Map<
    string,
    {
      id: string;
      requestId: string;
      organizationId: string;
      status: "PENDING" | "APPROVED" | "REJECTED";
      expiresAt: Date;
      reviewerId: string | null;
    }
  >();
  const requestStatuses = new Map<string, "PENDING_APPROVAL" | "DENIED" | "EXECUTED">();
  const audits: { event: string; organizationId: string; requestId: string; reviewerId: string }[] = [];

  const store: ApprovalsStore = {
    async decidePendingApproval({ approvalId, organizationId, reviewerId, decision, now: checkNow }) {
      const approval = approvals.get(approvalId);
      if (!approval) return false;
      if (approval.organizationId !== organizationId) return false;
      if (approval.status !== "PENDING" || approval.expiresAt <= checkNow) return false;

      approval.status = decision;
      approval.reviewerId = reviewerId;
      if (decision === "REJECTED" && requestStatuses.get(approval.requestId) === "PENDING_APPROVAL") {
        requestStatuses.set(approval.requestId, "DENIED");
      }
      audits.push({
        event: `APPROVAL_${decision}`,
        organizationId,
        requestId: approval.requestId,
        reviewerId,
      });
      return true;
    },
  };

  approvals.set("apr-org-a", {
    id: "apr-org-a",
    requestId: "req-org-a",
    organizationId: "org-a",
    status: "PENDING",
    expiresAt: new Date("2026-11-30T12:15:00.000Z"),
    reviewerId: null,
  });
  requestStatuses.set("req-org-a", "PENDING_APPROVAL");

  approvals.set("apr-expired", {
    id: "apr-expired",
    requestId: "req-expired",
    organizationId: "org-a",
    status: "PENDING",
    expiresAt: new Date("2026-11-30T11:59:00.000Z"),
    reviewerId: null,
  });
  requestStatuses.set("req-expired", "PENDING_APPROVAL");

  const service = createApprovalsService(store, () => now);
  return { service, approvals, requestStatuses, audits };
}

test("cross-tenant reviewer cannot approve or reject another organization's approval", async () => {
  const h = createApprovalsHarness();
  const ok = await h.service.decideApproval({ id: "user-b", organizationId: "org-b" }, "apr-org-a", "APPROVED");
  assert.equal(ok, false);
  assert.equal(h.approvals.get("apr-org-a")?.status, "PENDING");
  assert.equal(h.audits.length, 0);
});

test("expired approval cannot be decided", async () => {
  const h = createApprovalsHarness();
  const ok = await h.service.decideApproval({ id: "user-a", organizationId: "org-a" }, "apr-expired", "APPROVED");
  assert.equal(ok, false);
  assert.equal(h.approvals.get("apr-expired")?.status, "PENDING");
});

test("approving transitions once and prevents duplicate decisions", async () => {
  const h = createApprovalsHarness();
  const first = await h.service.decideApproval({ id: "user-a", organizationId: "org-a" }, "apr-org-a", "APPROVED");
  const second = await h.service.decideApproval({ id: "user-a2", organizationId: "org-a" }, "apr-org-a", "REJECTED");
  assert.equal(first, true);
  assert.equal(second, false);
  assert.equal(h.approvals.get("apr-org-a")?.status, "APPROVED");
  assert.equal(h.approvals.get("apr-org-a")?.reviewerId, "user-a");
  assert.equal(h.audits.length, 1);
  assert.equal(h.audits[0]?.event, "APPROVAL_APPROVED");
});

test("rejecting updates ToolRequest status to DENIED and records audit event", async () => {
  const h = createApprovalsHarness();
  const ok = await h.service.decideApproval({ id: "user-a", organizationId: "org-a" }, "apr-org-a", "REJECTED");
  assert.equal(ok, true);
  assert.equal(h.approvals.get("apr-org-a")?.status, "REJECTED");
  assert.equal(h.requestStatuses.get("req-org-a"), "DENIED");
  assert.equal(h.audits[0]?.event, "APPROVAL_REJECTED");
});
