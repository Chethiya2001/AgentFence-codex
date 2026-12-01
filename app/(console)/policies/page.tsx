import { Suspense } from "react";
import { requireUser } from "@/server/auth/session";
import { db } from "@/server/database/client";
import { IconPolicy } from "@/components/icons";
import { Badge, EmptyState, PageHeader, TableSkeleton } from "@/components/ui";
import { CreatePolicyForm, PolicyRowActions, PolicySimulator } from "./policy-forms";

export const metadata = { title: "Policies · AgentFence" };

export default function PoliciesPage() {
  return (
    <>
      <PageHeader
        title="Policies"
        description="Deterministic rules evaluated on every request. Requests that match no allow rule are denied, and a matching deny always wins."
      />
      <Suspense fallback={<TableSkeleton rows={4} cols={6} />}>
        <PoliciesTable />
      </Suspense>
    </>
  );
}

const effectBadge = {
  ALLOW: <Badge tone="ok">Allow</Badge>,
  DENY: <Badge tone="bad">Deny</Badge>,
  REQUIRE_APPROVAL: <Badge tone="warn">Require approval</Badge>,
} as const;

async function PoliciesTable() {
  const user = await requireUser("/policies");
  const policies = await db.policy.findMany({
    where: { organizationId: user.organizationId },
    orderBy: [{ priority: "desc" }, { slug: "asc" }],
  });

  return (
    <div className="stack">
      <CreatePolicyForm />
      <div className="card">
        {policies.length === 0 ? (
          <EmptyState icon={<IconPolicy />} title="No policies configured">
            Every request will be denied until an allow policy is added.
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Policy</th>
                  <th>Effect</th>
                  <th>Applies to</th>
                  <th className="num">Priority</th>
                  <th className="num">Version</th>
                  <th>State</th>
                  <th className="num"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {policies.map((policy) => {
                  const scope = [
                    policy.toolId && ["tool", policy.toolId],
                    policy.classification && ["data", policy.classification.toLowerCase()],
                    policy.destination && ["destination", policy.destination.toLowerCase()],
                    policy.requiredPermission && ["requires", policy.requiredPermission],
                  ].filter(Boolean) as [string, string][];
                  return (
                    <tr key={policy.id}>
                      <td className="primary">
                        {policy.name}
                        <span className="sub mono">{policy.slug}</span>
                      </td>
                      <td>{effectBadge[policy.effect]}</td>
                      <td>
                        {scope.length ? (
                          <div className="tags">
                            {scope.map(([k, v]) => (
                              <span className="tag" key={k}>
                                {k}: {v}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="muted">All requests</span>
                        )}
                      </td>
                      <td className="num">{policy.priority}</td>
                      <td className="num">v{policy.version}</td>
                      <td>{policy.enabled ? <Badge tone="ok">Enabled</Badge> : <Badge tone="neutral">Disabled</Badge>}</td>
                      <td>
                        <PolicyRowActions id={policy.id} slug={policy.slug} enabled={policy.enabled} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <PolicySimulator />
    </div>
  );
}
