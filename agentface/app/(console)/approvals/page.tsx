import { Suspense } from "react";
import { decideApprovalAction } from "@/app/(console)/approvals/actions";
import { requireUser } from "@/server/auth/session";
import { db } from "@/server/database/client";
import { formatDateTime, timeUntil } from "@/components/format";
import { ConfirmButton } from "@/components/confirm-button";
import { IconApproval } from "@/components/icons";
import { Alert, EmptyState, PageHeader, StatusBadge, TableSkeleton, ToolName } from "@/components/ui";

export const metadata = { title: "Approvals · AgentFence" };

export default function ApprovalsPage({ searchParams }: PageProps<"/approvals">) {
  return (
    <>
      <PageHeader
        title="Approvals"
        description="Requests a policy has held for human review. An approval applies only to the exact arguments shown, and expires if not acted on."
      />
      <Suspense fallback={<TableSkeleton rows={3} cols={5} />}>
        <ApprovalQueue searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ApprovalQueue({ searchParams }: { searchParams: PageProps<"/approvals">["searchParams"] }) {
  const [user, params] = await Promise.all([requireUser("/approvals"), searchParams]);
  const now = new Date();
  const [pending, history] = await Promise.all([
    db.approval.findMany({
      where: { status: "PENDING", expiresAt: { gt: now }, request: { organizationId: user.organizationId } },
      include: { request: { include: { agent: { select: { name: true } } } } },
      orderBy: { expiresAt: "asc" },
    }),
    db.approval.findMany({
      where: {
        request: { organizationId: user.organizationId },
        OR: [{ status: { not: "PENDING" } }, { expiresAt: { lte: now } }],
      },
      include: {
        request: { include: { agent: { select: { name: true } } } },
        reviewer: { select: { name: true, email: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 25,
    }),
  ]);

  return (
    <div className="stack">
      {params.updated === "1" && (
        <Alert tone="ok">Decision recorded. If approved, the agent can call execute again with the same idempotency key.</Alert>
      )}
      {params.error === "unavailable" && (
        <Alert tone="bad">That approval is no longer pending — it may have expired or been decided by someone else.</Alert>
      )}
      {params.error === "invalid-request" && (
        <Alert tone="bad">The decision could not be processed. Refresh the page and try again.</Alert>
      )}

      <div className="card">
        <div className="card-header">
          <div>
            <h2>Pending review</h2>
            <p>{pending.length === 0 ? "Queue is clear." : `${pending.length} request${pending.length === 1 ? "" : "s"} awaiting decision.`}</p>
          </div>
        </div>
        {pending.length === 0 ? (
          <EmptyState icon={<IconApproval />} title="Nothing to review">
            Requests that match a “require approval” policy will wait here until someone in your workspace decides.
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Tool</th>
                  <th>Agent</th>
                  <th>Arguments</th>
                  <th>Expires in</th>
                  <th className="num">Decision</th>
                </tr>
              </thead>
              <tbody>
                {pending.map((approval) => (
                  <tr key={approval.id}>
                    <td className="primary"><ToolName id={approval.request.toolId} /></td>
                    <td>{approval.request.agent.name}</td>
                    <td className="args"><code>{JSON.stringify(approval.request.arguments, null, 2)}</code></td>
                    <td className="nowrap" title={approval.expiresAt.toISOString()}>{timeUntil(approval.expiresAt)}</td>
                    <td>
                      <form action={decideApprovalAction} className="row-actions">
                        <input type="hidden" name="approvalId" value={approval.id} />
                        <ConfirmButton
                          className="btn btn-danger btn-sm"
                          name="decision"
                          value="REJECTED"
                          confirm={`Reject ${approval.request.toolId} for ${approval.request.agent.name}? The request will be permanently denied.`}
                        >
                          Reject
                        </ConfirmButton>
                        <ConfirmButton
                          className="btn btn-primary btn-sm"
                          name="decision"
                          value="APPROVED"
                          confirm={`Approve ${approval.request.toolId} for ${approval.request.agent.name} with these exact arguments?`}
                        >
                          Approve
                        </ConfirmButton>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {history.length > 0 && (
        <div className="card">
          <div className="card-header">
            <div>
              <h2>Recent decisions</h2>
              <p>Latest approved, rejected, and expired review items.</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Tool</th>
                  <th>Agent</th>
                  <th>Outcome</th>
                  <th>Reviewer</th>
                  <th className="num">Updated</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => {
                  const outcome =
                    item.status === "PENDING" && item.expiresAt <= now
                      ? "EXPIRED"
                      : item.request.status === "EXECUTED"
                        ? "EXECUTED"
                        : item.status;
                  return (
                    <tr key={item.id}>
                      <td className="primary"><ToolName id={item.request.toolId} /></td>
                      <td>{item.request.agent.name}</td>
                      <td><StatusBadge status={outcome} /></td>
                      <td>{item.reviewer ? (item.reviewer.name ?? item.reviewer.email) : <span className="muted">—</span>}</td>
                      <td className="num nowrap" title={item.updatedAt.toISOString()}>{formatDateTime(item.updatedAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
