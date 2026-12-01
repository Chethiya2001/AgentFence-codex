import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/server/auth/session";
import { db } from "@/server/database/client";
import { formatDateTime } from "@/components/format";
import { IconAudit } from "@/components/icons";
import { Badge, EmptyState, PageHeader, TableSkeleton } from "@/components/ui";

export const metadata = { title: "Audit log · AgentFence" };

export default function AuditPage({ searchParams }: PageProps<"/audit">) {
  return (
    <>
      <PageHeader
        title="Audit log"
        description="An append-only record of policy decisions, approvals, tool executions and administrative changes. Showing up to the latest 100 matching events."
      />
      <Suspense fallback={<TableSkeleton rows={8} cols={5} />}>
        <AuditTable searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const eventTone = (event: string) =>
  /DENY|REJECT|REVOKED|REMOVED|DELETED|BLOCKED/.test(event)
    ? "bad"
    : /APPROVED|ALLOW|EXECUTED|CREATED/.test(event)
      ? "ok"
      : /REQUIRE_APPROVAL|RESET|UPDATED|CHANGED/.test(event)
        ? "warn"
        : "neutral";

const eventLabel = (event: string) =>
  event.toLowerCase().replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

async function AuditTable({
  searchParams,
}: {
  searchParams: PageProps<"/audit">["searchParams"];
}) {
  const [user, params] = await Promise.all([requireUser("/audit"), searchParams]);
  const query = typeof params.q === "string" ? params.q.trim() : "";

  const events = await db.auditEvent.findMany({
    where: {
      organizationId: user.organizationId,
      ...(query
        ? {
            OR: [
              { event: { contains: query, mode: "insensitive" } },
              { detail: { contains: query, mode: "insensitive" } },
              { requestId: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="stack">
      <form action="/audit" method="get" className="inline-form">
        <div className="field">
          <label htmlFor="audit-search" className="sr-only">Filter audit events</label>
          <input
            className="input"
            id="audit-search"
            name="q"
            defaultValue={query}
            placeholder="Filter by event, detail, or request ID…"
          />
        </div>
        <button className="btn btn-secondary" type="submit">Filter</button>
        {query && (
          <Link className="btn btn-ghost" href="/audit">
            Clear
          </Link>
        )}
      </form>

      {events.length === 0 ? (
        <div className="card">
          <EmptyState icon={<IconAudit />} title={query ? "No matching events" : "No events yet"}>
            {query
              ? "Try a different search term or clear the filter."
              : "Events are written automatically whenever the gateway makes a decision or runs a tool."}
          </EmptyState>
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Detail</th>
                  <th>Request ID</th>
                  <th>Metadata</th>
                  <th className="num">Time</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <tr key={event.id}>
                    <td><Badge tone={eventTone(event.event)}>{eventLabel(event.event)}</Badge></td>
                    <td className="reason">{event.detail ?? <span className="muted">—</span>}</td>
                    <td>{event.requestId ? <code>{event.requestId}</code> : <span className="muted">—</span>}</td>
                    <td className="args">
                      {event.metadata ? (
                        <details>
                          <summary className="link" style={{ cursor: "pointer", fontSize: 12.5 }}>View</summary>
                          <pre className="code-block" style={{ marginTop: 8, padding: "8px 10px", fontSize: 11.5 }}>
                            {JSON.stringify(event.metadata, null, 2)}
                          </pre>
                        </details>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td className="num nowrap" title={event.createdAt.toISOString()}>
                      {formatDateTime(event.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
