import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/server/auth/session";
import { db } from "@/server/database/client";
import { formatDateTime } from "@/components/format";
import { IconRequests } from "@/components/icons";
import { DecisionBadge, EmptyState, PageHeader, StatusBadge, TableSkeleton, ToolName } from "@/components/ui";

export const metadata = { title: "Requests · AgentFence" };

export default function RequestsPage() {
  return (
    <>
      <PageHeader title="Requests" description="Every tool call evaluated by the gateway, newest first. Arguments are shown exactly as normalized and evaluated." />
      <Suspense fallback={<TableSkeleton rows={8} cols={6} />}>
        <RequestsTable />
      </Suspense>
    </>
  );
}

async function RequestsTable() {
  const user = await requireUser("/requests");
  const requests = await db.toolRequest.findMany({
    where: { organizationId: user.organizationId },
    include: { agent: { select: { name: true } }, approval: { select: { status: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  if (requests.length === 0) {
    return (
      <div className="card">
        <EmptyState icon={<IconRequests />} title="No requests recorded" action={<Link className="btn btn-secondary btn-sm" href="/guide#quickstart">Send your first request</Link>}>
          When an agent calls the gateway, the decision, reason and arguments are recorded here.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Decision</th><th>Tool</th><th>Agent</th><th>Status</th><th>Reason</th><th className="num">Created</th></tr></thead>
          <tbody>
            {requests.map((request) => (
              <tr key={request.id}>
                <td><DecisionBadge decision={request.decision} /></td>
                <td className="primary"><ToolName id={request.toolId} /></td>
                <td>{request.agent.name}</td>
                <td><StatusBadge status={request.approval && request.approval.status !== "PENDING" && request.status !== "EXECUTED" ? request.approval.status : request.status} /></td>
                <td className="reason">{request.reason ?? <span className="muted">—</span>}</td>
                <td className="num nowrap" title={request.createdAt.toISOString()}>{formatDateTime(request.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {requests.length === 100 && <p className="muted" style={{ padding: "10px 16px", borderTop: "1px solid var(--border)", fontSize: 12.5 }}>Showing the 100 most recent requests.</p>}
    </div>
  );
}
