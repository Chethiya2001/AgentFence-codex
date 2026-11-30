import { Suspense } from "react";
import { decideApprovalAction } from "@/app/(console)/approvals/actions";
import { requireUser } from "@/server/auth/session";
import { db } from "@/server/database/client";
import { timeUntil } from "@/components/format";
import { IconApproval } from "@/components/icons";
import { Alert, EmptyState, PageHeader, TableSkeleton, ToolName } from "@/components/ui";

export const metadata = { title: "Approvals · AgentFence" };

export default function ApprovalsPage({ searchParams }: PageProps<"/approvals">) {
  return (
    <>
      <PageHeader title="Approvals" description="Requests a policy has held for human review. An approval applies only to the exact arguments shown, and expires if not acted on." />
      <Suspense fallback={<TableSkeleton rows={3} cols={5} />}>
        <ApprovalQueue searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ApprovalQueue({ searchParams }: { searchParams: PageProps<"/approvals">["searchParams"] }) {
  const [user, params] = await Promise.all([requireUser("/approvals"), searchParams]);
  const approvals = await db.approval.findMany({
    where: { status: "PENDING", expiresAt: { gt: new Date() }, request: { organizationId: user.organizationId } },
    include: { request: { include: { agent: { select: { name: true } } } } },
    orderBy: { expiresAt: "asc" },
  });
  const isAdmin = user.role === "ADMIN";

  return (
    <div className="stack">
      {params.updated === "1" && <Alert tone="ok">Decision recorded. If approved, the agent can call execute again with the same idempotency key.</Alert>}
      {params.error === "unavailable" && <Alert tone="bad">That approval is no longer pending — it may have expired or been decided by someone else.</Alert>}
      {params.error === "invalid-request" && <Alert tone="bad">The decision could not be processed. Refresh the page and try again.</Alert>}
      {!isAdmin && <Alert tone="info">You can view the queue, but only organization administrators can approve or reject requests.</Alert>}

      <div className="card">
        {approvals.length === 0 ? (
          <EmptyState icon={<IconApproval />} title="Nothing to review">
            Requests that match a “require approval” policy will wait here until an administrator decides.
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Tool</th><th>Agent</th><th>Arguments</th><th>Expires in</th>{isAdmin && <th className="num">Decision</th>}</tr></thead>
              <tbody>
                {approvals.map((approval) => (
                  <tr key={approval.id}>
                    <td className="primary"><ToolName id={approval.request.toolId} /></td>
                    <td>{approval.request.agent.name}</td>
                    <td className="args"><code>{JSON.stringify(approval.request.arguments, null, 2)}</code></td>
                    <td className="nowrap" title={approval.expiresAt.toISOString()}>{timeUntil(approval.expiresAt)}</td>
                    {isAdmin && (
                      <td>
                        <form action={decideApprovalAction} className="row-actions">
                          <input type="hidden" name="approvalId" value={approval.id} />
                          <button className="btn btn-danger btn-sm" name="decision" value="REJECTED" type="submit">Reject</button>
                          <button className="btn btn-primary btn-sm" name="decision" value="APPROVED" type="submit">Approve</button>
                        </form>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
