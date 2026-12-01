import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { db } from "@/server/database/client";
import { requireUser } from "@/server/auth/session";
import { timeAgo } from "@/components/format";
import { IconArrowRight, IconCheck, IconRequests } from "@/components/icons";
import { DecisionBadge, EmptyState, PageHeader, TableSkeleton, ToolName } from "@/components/ui";

export const metadata = { title: "Overview · AgentFence" };

export default function OverviewPage() {
  return (
    <>
      <PageHeader title="Overview" description="Gateway activity and enforcement for your organization." />
      <Suspense fallback={<OverviewSkeleton />}>
        <Dashboard />
      </Suspense>
    </>
  );
}

async function Dashboard() {
  const user = await requireUser("/overview");
  const org = user.organizationId;
  const now = new Date();
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);

  const [requestsToday, blockedToday, pending, activeAgents, recent, activeKeys, totalRequests, policyCount] = await Promise.all([
    db.toolRequest.count({ where: { organizationId: org, createdAt: { gte: startOfDay } } }),
    db.toolRequest.count({ where: { organizationId: org, createdAt: { gte: startOfDay }, decision: "DENY" } }),
    db.approval.count({ where: { status: "PENDING", expiresAt: { gt: now }, request: { organizationId: org } } }),
    db.agent.count({ where: { organizationId: org, status: "ACTIVE" } }),
    db.toolRequest.findMany({ where: { organizationId: org }, orderBy: { createdAt: "desc" }, take: 8, include: { agent: { select: { name: true } } } }),
    db.agentCredential.count({ where: { revokedAt: null, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }], agent: { organizationId: org, status: "ACTIVE" } } }),
    db.toolRequest.count({ where: { organizationId: org } }),
    db.policy.count({ where: { organizationId: org, enabled: true } }),
  ]);

  const setup = [
    { done: policyCount > 0, label: "Policies configured", detail: `${policyCount} enabled`, href: "/policies" },
    { done: activeKeys > 0, label: "Create an API key", detail: activeKeys ? `${activeKeys} active` : "Issue a key for your agent", href: "/api-access" },
    { done: totalRequests > 0, label: "Send a gateway request", detail: totalRequests ? `${totalRequests} recorded` : "Call /api/v1/gateway/evaluate", href: "/guide#quickstart" },
  ];
  const setupComplete = setup.every((step) => step.done);

  return (
    <>
      <section className="stats" aria-label="Today">
        <Stat label="Requests today" value={requestsToday} note="Since midnight" />
        <Stat label="Blocked today" value={blockedToday} note={requestsToday ? `${Math.round((blockedToday / requestsToday) * 100)}% of requests` : "No requests yet"} tone={blockedToday ? "bad" : undefined} />
        <Stat label="Awaiting review" value={pending} note={pending ? <Link className="link" href="/approvals">Review now</Link> : "Queue is clear"} tone={pending ? "warn" : undefined} />
        <Stat label="Active agents" value={activeAgents} note={`${activeKeys} active API key${activeKeys === 1 ? "" : "s"}`} />
      </section>

      <div className={setupComplete ? "" : "grid-2"}>
        <section className="card">
          <div className="card-header">
            <div>
              <h2>Recent decisions</h2>
              <p>The latest requests evaluated by the gateway.</p>
            </div>
            {recent.length > 0 && <Link className="btn btn-ghost btn-sm" href="/requests">View all <IconArrowRight size={14} /></Link>}
          </div>
          {recent.length === 0 ? (
            <EmptyState icon={<IconRequests />} title="No requests yet" action={<Link className="btn btn-secondary btn-sm" href="/guide#quickstart">Read the quickstart</Link>}>
              Decisions appear here as soon as an agent calls the gateway.
            </EmptyState>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Decision</th><th>Tool</th><th>Agent</th><th className="num">Time</th></tr></thead>
                <tbody>
                  {recent.map((r) => (
                    <tr key={r.id}>
                      <td><DecisionBadge decision={r.decision} /></td>
                      <td className="primary"><ToolName id={r.toolId} /></td>
                      <td>{r.agent.name}</td>
                      <td className="num nowrap" title={r.createdAt.toISOString()}>{timeAgo(r.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {!setupComplete && (
          <section className="card">
            <div className="card-header"><div><h2>Finish setup</h2><p>{setup.filter((s) => s.done).length} of {setup.length} complete</p></div></div>
            <ul className="setup-list">
              {setup.map((step) => (
                <li key={step.label}>
                  <Link href={step.href} className="setup-item" data-done={step.done || undefined}>
                    <span className="setup-check" aria-hidden="true">{step.done && <IconCheck size={12} />}</span>
                    <span>
                      <span className="setup-title">{step.label}</span>
                      <span className="setup-detail">{step.detail}</span>
                    </span>
                    <span className="sr-only">{step.done ? "(complete)" : "(to do)"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}

function Stat({ label, value, note, tone }: { label: string; value: number; note: ReactNode; tone?: "bad" | "warn" }) {
  return (
    <article className="card stat">
      <div className="stat-label">{label}</div>
      <div className={`stat-value ${tone ?? ""}`}>{value.toLocaleString("en-US")}</div>
      <div className="stat-note">{note}</div>
    </article>
  );
}

function OverviewSkeleton() {
  return (
    <>
      <section className="stats" aria-hidden="true">
        {Array.from({ length: 4 }, (_, i) => (
          <article key={i} className="card stat"><div className="skeleton" style={{ height: 10, width: 90 }} /><div className="skeleton" style={{ height: 24, width: 50, marginTop: 12 }} /><div className="skeleton" style={{ height: 9, width: 110, marginTop: 10 }} /></article>
        ))}
      </section>
      <TableSkeleton rows={6} cols={4} />
    </>
  );
}
