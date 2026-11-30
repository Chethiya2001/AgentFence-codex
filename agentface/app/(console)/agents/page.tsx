import { ConsoleSidebar } from "@/components/console-sidebar";
import { requireUser } from "@/server/auth/session";
import { db } from "@/server/database/client";

export const instant = false;

export default async function AgentsPage() {
  const user = await requireUser("/agents");
  const agents = await db.agent.findMany({ where: { organizationId: user.organizationId }, include: { credentials: { select: { expiresAt: true, revokedAt: true } }, _count: { select: { requests: true } } }, orderBy: { name: "asc" } });
  return <main className="console"><ConsoleSidebar active="/agents" /><div className="content"><header><div><p className="eyebrow">IDENTITY INVENTORY</p><h1>Agents</h1><p className="pageIntro">Server-registered agents and their current permissions.</p></div></header><section className="panel">{agents.length === 0 ? <p>No agents are registered for this organization.</p> : <table><thead><tr><th>Name</th><th>Status</th><th>Permissions</th><th>Credentials</th><th>Requests</th></tr></thead><tbody>{agents.map((agent) => <tr key={agent.id}><td>{agent.name}</td><td><span className={`pill ${agent.status === "ACTIVE" ? "allow" : "deny"}`}>{agent.status}</span></td><td>{agent.permissions.length ? agent.permissions.join(", ") : "No permissions"}</td><td>{agent.credentials.filter((credential) => !credential.revokedAt && (!credential.expiresAt || credential.expiresAt > new Date())).length} active</td><td>{agent._count.requests}</td></tr>)}</tbody></table>}</section></div></main>;
}
