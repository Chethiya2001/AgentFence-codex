import { Suspense } from "react";
import { ApiKeyForm } from "@/app/(console)/api-access/api-key-form";
import { revokeApiKey } from "@/app/(console)/api-access/actions";
import { requireUser } from "@/server/auth/session";
import { ConfirmButton } from "@/components/confirm-button";
import { db } from "@/server/database/client";
import { formatDate, timeAgo } from "@/components/format";
import { IconKey } from "@/components/icons";
import { Alert, Badge, EmptyState, PageHeader, TableSkeleton } from "@/components/ui";

export const metadata = { title: "API keys · AgentFence" };

export default function ApiAccessPage() {
  return (
    <>
      <PageHeader title="API keys" description="Credentials your agents use to authenticate with the gateway. Keys are hashed at rest and shown only once." />
      <Suspense fallback={<TableSkeleton rows={3} cols={4} />}>
        <CredentialsTable />
      </Suspense>
    </>
  );
}

async function CredentialsTable() {
  const user = await requireUser("/api-access");
  const now = new Date();
  const credentials = await db.agentCredential.findMany({
    where: { agent: { organizationId: user.organizationId } },
    include: { agent: { select: { name: true, status: true } } },
    orderBy: { createdAt: "desc" },
  });

  const isAdmin = user.role === "ADMIN";

  return (
    <div className="stack">
      {isAdmin ? <ApiKeyForm /> : <Alert tone="info">Only organization administrators can create or revoke API keys.</Alert>}
    <section className="card">
      <div className="card-header"><div><h2>Issued keys</h2><p>Revoking a key takes effect immediately for all gateway calls.</p></div></div>
      {credentials.length === 0 ? (
        <EmptyState icon={<IconKey />} title="No keys issued">{isAdmin ? "Create a key above to connect your first agent." : "An administrator can issue keys for your agents."}</EmptyState>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Agent</th><th>Status</th><th>Created</th><th className="num"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {credentials.map((credential) => {
                const revoked = Boolean(credential.revokedAt);
                const expired = !revoked && credential.expiresAt !== null && credential.expiresAt <= now;
                const inactive = credential.agent.status !== "ACTIVE";
                const active = !revoked && !expired && !inactive;
                return (
                  <tr key={credential.id}>
                    <td className="primary">{credential.agent.name}<span className="sub mono">{credential.id}</span></td>
                    <td>{active ? <Badge tone="ok">Active</Badge> : revoked ? <Badge tone="bad">Revoked</Badge> : expired ? <Badge tone="neutral">Expired</Badge> : <Badge tone="neutral">Agent inactive</Badge>}</td>
                    <td className="nowrap" title={credential.createdAt.toISOString()}>{formatDate(credential.createdAt)} <span className="muted">· {timeAgo(credential.createdAt)}</span></td>
                    <td>
                      {active && isAdmin && (
                        <form action={revokeApiKey} className="row-actions">
                          <input type="hidden" name="credentialId" value={credential.id} />
                          <ConfirmButton className="btn btn-danger btn-sm" confirm={`Revoke this key for ${credential.agent.name}? Calls using it will fail immediately.`}>Revoke</ConfirmButton>
                        </form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
    </div>
  );
}
