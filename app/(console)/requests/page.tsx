import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/server/auth/session";
import { db } from "@/server/database/client";
import type { Decision } from "@/server/policy-engine";
import { formatDateTime } from "@/components/format";
import { IconRequests } from "@/components/icons";
import { DecisionBadge, EmptyState, PageHeader, StatusBadge, TableSkeleton, ToolName } from "@/components/ui";

export const metadata = { title: "Requests · AgentFence" };

const DECISION_FILTERS: { label: string; value?: Decision }[] = [
  { label: "All" },
  { label: "Allowed", value: "ALLOW" },
  { label: "Needs approval", value: "REQUIRE_APPROVAL" },
  { label: "Denied", value: "DENY" },
];

export default function RequestsPage({ searchParams }: PageProps<"/requests">) {
  return (
    <>
      <PageHeader
        title="Requests"
        description="Every tool call evaluated by the gateway, newest first. Arguments are shown exactly as normalized and evaluated."
      />
      <Suspense fallback={<TableSkeleton rows={8} cols={7} />}>
        <RequestsTable searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function RequestsTable({
  searchParams,
}: {
  searchParams: PageProps<"/requests">["searchParams"];
}) {
  const [user, params] = await Promise.all([requireUser("/requests"), searchParams]);
  const rawDecision = typeof params.decision === "string" ? params.decision : "";
  const activeDecision =
    rawDecision === "ALLOW" || rawDecision === "DENY" || rawDecision === "REQUIRE_APPROVAL"
      ? rawDecision
      : undefined;

  const requests = await db.toolRequest.findMany({
    where: {
      organizationId: user.organizationId,
      ...(activeDecision ? { decision: activeDecision } : {}),
    },
    include: { agent: { select: { name: true } }, approval: { select: { status: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="stack">
      <div className="row-actions" style={{ justifyContent: "flex-start", flexWrap: "wrap" }}>
        {DECISION_FILTERS.map((filter) => {
          const isCurrent = filter.value === activeDecision;
          const href = filter.value ? `/requests?decision=${filter.value}` : "/requests";
          return (
            <Link
              key={filter.label}
              href={href}
              className={`btn btn-sm ${isCurrent ? "btn-primary" : "btn-secondary"}`}
              aria-current={isCurrent ? "page" : undefined}
            >
              {filter.label}
            </Link>
          );
        })}
      </div>

      {requests.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<IconRequests />}
            title={activeDecision ? "No matching requests" : "No requests recorded"}
            action={
              activeDecision ? (
                <Link className="btn btn-secondary btn-sm" href="/requests">Clear filter</Link>
              ) : (
                <Link className="btn btn-secondary btn-sm" href="/guide#quickstart">Send your first request</Link>
              )
            }
          >
            When an agent calls the gateway, the decision, reason and arguments are recorded here.
          </EmptyState>
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Decision</th>
                  <th>Tool</th>
                  <th>Agent</th>
                  <th>Arguments</th>
                  <th>Status</th>
                  <th>Reason</th>
                  <th className="num">Created</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => (
                  <tr key={request.id}>
                    <td><DecisionBadge decision={request.decision} /></td>
                    <td className="primary"><ToolName id={request.toolId} /></td>
                    <td>{request.agent.name}</td>
                    <td className="args">
                      <details>
                        <summary className="link" style={{ cursor: "pointer", fontSize: 12.5 }}>
                          Inspect <span className="muted mono">({request.argumentHash.slice(0, 8)}…)</span>
                        </summary>
                        <pre className="code-block" style={{ marginTop: 8, padding: "8px 10px", fontSize: 11.5 }}>
                          {JSON.stringify(request.arguments, null, 2)}
                        </pre>
                      </details>
                    </td>
                    <td>
                      <StatusBadge
                        status={
                          request.approval && request.approval.status !== "PENDING" && request.status !== "EXECUTED"
                            ? request.approval.status
                            : request.status
                        }
                      />
                    </td>
                    <td className="reason">{request.reason ?? <span className="muted">—</span>}</td>
                    <td className="num nowrap" title={request.createdAt.toISOString()}>
                      {formatDateTime(request.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {requests.length === 100 && (
            <p className="muted" style={{ padding: "10px 16px", borderTop: "1px solid var(--border)", fontSize: 12.5 }}>
              Showing the 100 most recent requests.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
