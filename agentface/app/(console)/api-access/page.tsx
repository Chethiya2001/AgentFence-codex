import { ConsoleSidebar } from "@/components/console-sidebar";
import { ApiKeyForm } from "@/app/api-access/api-key-form";
import { revokeApiKey } from "@/app/api-access/actions";
import { requireUser } from "@/server/auth/session";
import { db } from "@/server/database/client";

export const instant = false;

export default async function ApiAccessPage() {
  const user = await requireUser("/api-access");
  const credentials = await db.agentCredential.findMany({ where: { agent: { organizationId: user.organizationId } }, include: { agent: { select: { name: true, status: true } } }, orderBy: { createdAt: "desc" } });
  return <main className="console"><ConsoleSidebar active="/api-access" /><div className="content"><header><div><p className="eyebrow">DEVELOPER ACCESS</p><h1>API access</h1><p className="pageIntro">Create and revoke credentials for agents in {user.organizationName}. Plaintext keys are never stored.</p></div></header><ApiKeyForm /><section className="panel"><h2>Integration example</h2><pre>{`POST /api/v1/gateway/execute\nAuthorization: Bearer af_live_…\nContent-Type: application/json\n\n{"toolId":"read_internal_document","arguments":{"documentId":"employee-handbook"},"idempotencyKey":"unique-request-id"}`}</pre></section><section className="panel"><h2>Issued credentials</h2>{credentials.length === 0 ? <p>No API credentials have been issued.</p> : <table><thead><tr><th>Agent</th><th>Created</th><th>State</th><th>Action</th></tr></thead><tbody>{credentials.map((credential) => { const active = !credential.revokedAt && (!credential.expiresAt || credential.expiresAt > new Date()) && credential.agent.status === "ACTIVE"; return <tr key={credential.id}><td>{credential.agent.name}</td><td>{credential.createdAt.toLocaleString()}</td><td><span className={`pill ${active ? "allow" : "deny"}`}>{active ? "ACTIVE" : "REVOKED OR EXPIRED"}</span></td><td>{active ? <form action={revokeApiKey}><input type="hidden" name="credentialId" value={credential.id} /><button className="secondary" type="submit">Revoke</button></form> : "—"}</td></tr>; })}</tbody></table>}</section></div></main>;
}
