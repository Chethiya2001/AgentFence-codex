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
      <PageHeader title="Users" description="Everyone who can sign in to this workspace. Admins can add, edit, change roles of, reset passwords for and remove users; members can do everything else in the console." />
      <Suspense fallback={<TableSkeleton rows={3} cols={4} />}>
        <UsersContent />
      </Suspense>
    </>
  );
}

async function UsersContent() {
  const actor = await requireUser("/users");
  const users = await listUsers(actor);
  const canManage = actor.role === "ADMIN";
  const adminCount = users.filter((u) => u.role === "ADMIN").length;

  return (
    <div className="stack">
      {canManage ? (
        <AddUserForm />
      ) : (
        <Alert tone="info">You can see everyone in this workspace. Only admins can add, edit or remove users — ask an admin if you need access changed.</Alert>
      )}
      <section className="card">
        <div className="card-header">
          <div>
            <h2>Members</h2>
            <p>{users.length} {users.length === 1 ? "person" : "people"} · {adminCount} admin{adminCount === 1 ? "" : "s"}</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Role</th><th>Joined</th><th>Last sign-in</th>{canManage && <th className="num"><span className="sr-only">Actions</span></th>}</tr></thead>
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
                  canManage={canManage}
                />
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
