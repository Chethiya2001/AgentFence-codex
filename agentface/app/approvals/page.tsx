import Link from "next/link";
import { decideApprovalAction } from "@/app/approvals/actions";
import { requireUser } from "@/server/auth/session";
import { db } from "@/server/database/client";
import { ConsoleSidebar } from "@/components/console-sidebar";

export const instant = false;

export default async function ApprovalsPage() {
  const user = await requireUser("/approvals");
  const approvals = await db.approval.findMany({
    where: { status: "PENDING", expiresAt: { gt: new Date() }, request: { organizationId: user.organizationId } },
    include: { request: { include: { agent: { select: { name: true } } } } },
    orderBy: { expiresAt: "asc" },
  });
  return (
    <main className="console">
      <ConsoleSidebar active="/approvals" />
      <div className="content">
        <header><div><p className="eyebrow">REVIEW QUEUE</p><h1>Pending approvals</h1></div><Link className="secondary" href="/overview">Back to overview</Link></header>
        <section className="panel">
          {user.role !== "ADMIN" && <p>Only organization administrators can approve or reject requests.</p>}
          {approvals.length === 0 ? <p>No unexpired approvals are waiting for review.</p> : <table><thead><tr><th>Agent</th><th>Tool</th><th>Exact normalized arguments</th><th>Expires</th><th>Decision</th></tr></thead><tbody>{approvals.map((approval) => <tr key={approval.id}><td>{approval.request.agent.name}</td><td>{approval.request.toolId}</td><td><code>{JSON.stringify(approval.request.arguments)}</code></td><td>{approval.expiresAt.toLocaleString()}</td><td>{user.role === "ADMIN" ? <form action={decideApprovalAction} className="inlineActions"><input type="hidden" name="approvalId" value={approval.id} /><button name="decision" value="APPROVED" type="submit">Approve</button><button className="secondary" name="decision" value="REJECTED" type="submit">Reject</button></form> : "No permission"}</td></tr>)}</tbody></table>}
        </section>
      </div>
    </main>
  );
}
