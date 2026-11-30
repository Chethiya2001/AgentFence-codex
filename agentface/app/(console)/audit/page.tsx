import { Suspense } from "react";
import { requireUser } from "@/server/auth/session";
import { db } from "@/server/database/client";
import { formatDateTime } from "@/components/format";
import { IconAudit } from "@/components/icons";
import { Badge, EmptyState, PageHeader, TableSkeleton } from "@/components/ui";

export const metadata = { title: "Audit log · AgentFence" };

export default function AuditPage() {
  return (
    <>
      <PageHeader title="Audit log" description="An append-only record of policy decisions, approvals and tool executions. Showing the latest 100 events." />
      <Suspense fallback={<TableSkeleton rows={8} cols={4} />}>
        <AuditTable />
      </Suspense>
    </>
  );
}

const eventTone = (event: string) =>
  event.includes("DENY") || event.includes("REJECT") ? "bad" : event.includes("APPROVAL") ? "warn" : event.includes("ALLOW") || event.includes("EXECUTED") || event.includes("APPROVED") ? "ok" : "neutral";

const eventLabel = (event: string) => event.toLowerCase().replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

async function AuditTable() {
  const user = await requireUser("/audit");
  const events = await db.auditEvent.findMany({ where: { organizationId: user.organizationId }, orderBy: { createdAt: "desc" }, take: 100 });

  if (events.length === 0) {
    return <div className="card"><EmptyState icon={<IconAudit />} title="No events yet">Events are written automatically whenever the gateway makes a decision or runs a tool.</EmptyState></div>;
  }

  return (
    <div className="card">
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Event</th><th>Detail</th><th>Request ID</th><th className="num">Time</th></tr></thead>
          <tbody>
            {events.map((event) => (
              <tr key={event.id}>
                <td><Badge tone={eventTone(event.event)}>{eventLabel(event.event)}</Badge></td>
                <td className="reason">{event.detail ?? <span className="muted">—</span>}</td>
                <td>{event.requestId ? <code>{event.requestId}</code> : <span className="muted">—</span>}</td>
                <td className="num nowrap" title={event.createdAt.toISOString()}>{formatDateTime(event.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
