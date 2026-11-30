import { Suspense } from "react";
import { requireUser } from "@/server/auth/session";
import { listUsers } from "@/server/users/service";
import { formatDate, timeAgo } from "@/components/format";
import { Alert, PageHeader, TableSkeleton } from "@/components/ui";
import { AddUserForm, UserRow } from "./user-forms";

export const metadata = { title: "Users · AgentFence" };

export default function UsersPage() {
  return (
    <>
      <PageHeader title="Users" description="People who can sign in to this workspace. Admins can approve requests, manage API keys and manage users; members have read-only access." />
      <Suspense fallback={<TableSkeleton rows={3} cols={4} />}>
        <UsersContent />
      </Suspense>
    </>
  );
}

async function UsersContent() {
  const actor = await requireUser("/users");
  const users = await listUsers(actor);
  if (!users) return <Alert tone="info">Only organization administrators can manage users. Ask an admin in your workspace if you need access changed.</Alert>;

  const adminCount = users.filter((u) => u.role === "ADMIN").length;

  return (
    <div className="stack">
      <AddUserForm />
      <section className="card">
        <div className="card-header">
          <div>
            <h2>Members</h2>
            <p>{users.length} {users.length === 1 ? "person" : "people"} · {adminCount} admin{adminCount === 1 ? "" : "s"}</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Role</th><th>Joined</th><th>Last sign-in</th><th className="num"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {users.map((user) => (
                <UserRow
                  key={user.id}
                  user={{
                    id: user.id,
                    name: user.name ?? user.email,
                    email: user.email,
                    role: user.role,
                    joined: formatDate(user.createdAt),
                    lastSeen: user.sessions[0] ? timeAgo(user.sessions[0].createdAt) : null,
                  }}
                  isSelf={user.id === actor.id}
                  isLastAdmin={user.role === "ADMIN" && adminCount <= 1}
                />
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
