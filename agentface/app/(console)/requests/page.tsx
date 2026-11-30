import { ConsoleSidebar } from "@/components/console-sidebar";
import { requireUser } from "@/server/auth/session";
import { db } from "@/server/database/client";

export const instant = false;
const pillFor = { ALLOW: "allow", DENY: "deny", REQUIRE_APPROVAL: "review" } as const;

export default async function RequestsPage() {
  const user = await requireUser("/requests");
  const requests = await db.toolRequest.findMany({ where: { organizationId: user.organizationId }, include: { agent: { select: { name: true } }, approval: { select: { status: true } } }, orderBy: { createdAt: "desc" }, take: 100 });
  return <main className="console"><ConsoleSidebar active="/requests" /><div className="content"><header><div><p className="eyebrow">REQUEST INVESTIGATION</p><h1>Gateway requests</h1><p className="pageIntro">Latest 100 requests from your organization. Arguments are the normalized values evaluated by the gateway.</p></div></header><section className="panel">{requests.length === 0 ? <p>No gateway requests have been recorded.</p> : <table><thead><tr><th>Decision</th><th>Agent</th><th>Tool</th><th>Execution</th><th>Reason</th><th>Created</th></tr></thead><tbody>{requests.map((request) => <tr key={request.id}><td><span className={`pill ${pillFor[request.decision]}`}>{request.decision}</span></td><td>{request.agent.name}</td><td>{request.toolId}</td><td>{request.status}{request.approval ? ` · ${request.approval.status}` : ""}</td><td>{request.reason ?? "—"}</td><td>{request.createdAt.toLocaleString()}</td></tr>)}</tbody></table>}</section></div></main>;
}
