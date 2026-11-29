import { Suspense } from "react";
import Link from "next/link";
import { db } from "@/server/database/client";
import { requireUser } from "@/server/auth/session";
import { logout } from "@/app/login/actions";

const nav = ["Overview", "Agents", "Tools", "Policies", "Requests", "Approvals", "Audit", "Analytics", "Settings"];

export default function Overview() {
  return (
    <main className="console">
      <aside>
        <span className="brand">
          Agent<span>Fence</span>
        </span>
        <p>SECURITY OPERATIONS</p>
        {nav.map((item) => (
          <a className={item === "Overview" ? "active" : ""} href={item === "Overview" ? "/overview" : "#"} key={item}>
            {item}
          </a>
        ))}
      </aside>
      <div className="content">
        <Suspense fallback={<p className="eyebrow">Loading security posture…</p>}>
          <Dashboard />
        </Suspense>
      </div>
    </main>
  );
}

const pillFor = { ALLOW: ["allow", "ALLOW"], DENY: ["deny", "DENY"], REQUIRE_APPROVAL: ["review", "REVIEW"] } as const;

function timeAgo(date: Date) {
  const minutes = Math.round((Date.now() - date.getTime()) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  return hours < 24 ? `${hours} h ago` : date.toLocaleDateString();
}

async function Dashboard() {
  const user = await requireUser("/overview");
  const org = user.organizationId;
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [requestsToday, blockedToday, pending, recent] = await Promise.all([
    db.toolRequest.count({ where: { organizationId: org, createdAt: { gte: startOfDay } } }),
    db.toolRequest.count({ where: { organizationId: org, createdAt: { gte: startOfDay }, decision: "DENY" } }),
    db.approval.count({ where: { status: "PENDING", expiresAt: { gt: new Date() }, request: { organizationId: org } } }),
    db.toolRequest.findMany({ where: { organizationId: org }, orderBy: { createdAt: "desc" }, take: 10, include: { agent: { select: { name: true } } } }),
  ]);

  return (
    <>
      <header>
        <div>
          <p className="eyebrow">SECURITY POSTURE · {user.organizationName.toUpperCase()}</p>
          <h1>Operational overview</h1>
        </div>
        <div className="userBar">
          <span className="live">● Gateway healthy</span>
          <span className="muted">{user.name ?? user.email}</span>
          <form action={logout}>
            <button className="secondary" type="submit">Sign out</button>
          </form>
        </div>
      </header>
      <section className="metrics">
        <Metric label="Requests today" value={requestsToday} note="Gateway evaluations since midnight" />
        <Metric label="Blocked actions" value={blockedToday} note="Denied today" />
        <Metric label="Pending review" value={pending} note="Unexpired approval queue" />
      </section>
      <section className="panel">
        <div className="panelHeading">
          <div>
            <h2>Recent security decisions</h2>
            <p>Latest gateway requests for your organization.</p>
          </div>
          <Link href="/api/health">API health ↗</Link>
        </div>
        {recent.length === 0 ? (
          <p style={{ marginTop: 22 }}>No requests yet — try the gateway below.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Decision</th>
                <th>Agent</th>
                <th>Tool</th>
                <th>Reason</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((r) => (
                <tr key={r.id}>
                  <td>
                    <span className={`pill ${pillFor[r.decision][0]}`}>{pillFor[r.decision][1]}</span>
                  </td>
                  <td>{r.agent.name}</td>
                  <td>{r.toolId}</td>
                  <td>{r.reason ?? "—"}</td>
                  <td>{timeAgo(r.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <section className="panel code">
        <h2>Try the gateway</h2>
        <pre>{`POST /api/v1/gateway/evaluate\nAuthorization: Bearer af_demo_7ZrGm5CUhQpVYx9F\n\n{"toolId":"read_internal_document","arguments":{"documentId":"employee-handbook"},"idempotencyKey":"demo-request-001"}`}</pre>
      </section>
    </>
  );
}

function Metric({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <article className="metric">
      <p>{label}</p>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}
