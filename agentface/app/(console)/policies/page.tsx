import { ConsoleSidebar } from "@/components/console-sidebar";
import { requireUser } from "@/server/auth/session";
import { db } from "@/server/database/client";

export const instant = false;

export default async function PoliciesPage() {
  const user = await requireUser("/policies");
  const policies = await db.policy.findMany({ where: { organizationId: user.organizationId }, orderBy: [{ priority: "desc" }, { slug: "asc" }] });
  return <main className="console"><ConsoleSidebar active="/policies" /><div className="content"><header><div><p className="eyebrow">AUTHORIZATION CONFIGURATION</p><h1>Policies</h1><p className="pageIntro">Current deterministic rules, ordered by priority. Policy editing is not available in this release.</p></div></header><section className="panel">{policies.length === 0 ? <p>No policies are configured. Requests will be denied by default.</p> : <table><thead><tr><th>Policy</th><th>Effect</th><th>Priority</th><th>Scope</th><th>Version</th><th>State</th></tr></thead><tbody>{policies.map((policy) => <tr key={policy.id}><td><strong>{policy.name}</strong><br /><small>{policy.slug}</small></td><td><span className={`pill ${policy.effect === "ALLOW" ? "allow" : policy.effect === "DENY" ? "deny" : "review"}`}>{policy.effect}</span></td><td>{policy.priority}</td><td>{[policy.toolId, policy.classification, policy.destination, policy.requiredPermission].filter(Boolean).join(" · ") || "All requests"}</td><td>{policy.version}</td><td>{policy.enabled ? "Enabled" : "Disabled"}</td></tr>)}</tbody></table>}</section></div></main>;
}
