import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/server/auth/session";
import { db } from "@/server/database/client";
import { IconAgent } from "@/components/icons";
import { Badge, EmptyState, PageHeader, TableSkeleton } from "@/components/ui";
import { AgentPermissionsEditor, AgentStatusButton } from "./agent-controls";

export const metadata = { title: "Agents · AgentFence" };

export default function AgentsPage() {
  return (
    <>
      <PageHeader
        title="Agents"
        description="Identities allowed to call the gateway. Permissions are assigned server-side and can’t be changed by the agent."
        actions={<Link className="btn btn-primary" href="/api-access">New API key</Link>}
      />
      <Suspense fallback={<TableSkeleton rows={4} cols={6} />}>
        <AgentsTable />
      </Suspense>
    </>
  );
}

async function AgentsTable() {
  const user = await requireUser("/agents");
  const now = new Date();
  const agents = await db.agent.findMany({
    where: { organizationId: user.organizationId },
    include: {
      credentials: { select: { expiresAt: true, revokedAt: true } },
      _count: { select: { requests: true } },
    },
    orderBy: { name: "asc" },
  });

  if (agents.length === 0) {
    return (
      <div className="card">
        <EmptyState
          icon={<IconAgent />}
          title="No agents yet"
          action={<Link className="btn btn-primary btn-sm" href="/api-access">Create an API key</Link>}
        >
          Creating an API key registers a new agent with a minimal set of permissions.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Agent</th>
              <th>Status</th>
              <th>Permissions</th>
              <th className="num">Active keys</th>
              <th className="num">Requests</th>
              <th className="num"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {agents.map((agent) => {
              const activeKeys = agent.credentials.filter(
                (c) => !c.revokedAt && (!c.expiresAt || c.expiresAt > now),
              ).length;
              return (
                <tr key={agent.id}>
                  <td className="primary">
                    {agent.name}
                    <span className="sub mono">{agent.id}</span>
                  </td>
                  <td>
                    <Badge tone={agent.status === "ACTIVE" ? "ok" : "neutral"}>
                      {agent.status === "ACTIVE" ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td>
                    <AgentPermissionsEditor id={agent.id} permissions={agent.permissions} />
                  </td>
                  <td className="num">{activeKeys}</td>
                  <td className="num">{agent._count.requests.toLocaleString("en-US")}</td>
                  <td>
                    <AgentStatusButton id={agent.id} name={agent.name} status={agent.status} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
