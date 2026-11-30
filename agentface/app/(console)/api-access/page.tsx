import { Suspense } from "react";
import { ApiKeyForm } from "@/app/(console)/api-access/api-key-form";
import { KeyRow } from "@/app/(console)/api-access/key-actions";
import { credentialHint } from "@/server/api-access/keys";
import { requireUser } from "@/server/auth/session";
import { db } from "@/server/database/client";
import { formatDate, timeAgo } from "@/components/format";
import { IconKey } from "@/components/icons";
import { Alert, Badge, EmptyState, PageHeader, TableSkeleton } from "@/components/ui";

export const metadata = { title: "API keys · AgentFence" };

export default function ApiAccessPage() {
  return (
    <>
      <PageHeader title="API keys" description="Credentials your agents use to authenticate with the gateway. Copy an active key whenever you need it; revoke or delete keys you no longer use." />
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
      {isAdmin ? <ApiKeyForm /> : <Alert tone="info">You can copy active keys. Only organization administrators can create, revoke or delete them.</Alert>}
      <section className="card">
        <div className="card-header">
          <div>
            <h2>Issued keys</h2>
            <p>Keys are encrypted at rest. Copying or showing a key is recorded in the audit log. Revoking or deleting a key takes effect immediately.</p>
          </div>
        </div>
        {credentials.length === 0 ? (
          <EmptyState icon={<IconKey />} title="No keys issued">{isAdmin ? "Create a key above to connect your first agent." : "An administrator can issue keys for your agents."}</EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Agent</th><th>Key</th><th>Status</th><th>Created</th><th className="num"><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {credentials.map((credential) => {
                  const revoked = Boolean(credential.revokedAt);
                  const expired = !revoked && credential.expiresAt !== null && credential.expiresAt <= now;
                  const inactive = credential.agent.status !== "ACTIVE";
                  const active = !revoked && !expired && !inactive;
                  const hint = credentialHint(credential.secretCiphertext);
                  return (
                    <KeyRow
                      key={credential.id}
                      id={credential.id}
                      agentName={credential.agent.name}
                      hint={hint}
                      canReveal={!revoked && !expired && hint !== null}
                      isActive={!revoked && !expired}
                      isAdmin={isAdmin}
                    >
                      <td>{active ? <Badge tone="ok">Active</Badge> : revoked ? <Badge tone="bad">Revoked</Badge> : expired ? <Badge tone="neutral">Expired</Badge> : <Badge tone="neutral">Agent inactive</Badge>}</td>
                      <td className="nowrap" title={credential.createdAt.toISOString()}>{formatDate(credential.createdAt)} <span className="muted">· {timeAgo(credential.createdAt)}</span></td>
                    </KeyRow>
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
