import { logout } from "@/app/login/actions";
import { initials } from "@/components/format";
import { IconLogout } from "@/components/icons";
import { getCurrentUser } from "@/server/auth/session";

/** Reads the session; render inside a <Suspense> boundary. */
export async function UserMenu({ compact = false }: { compact?: boolean }) {
  const user = await getCurrentUser();
  if (!user) return null;
  const display = user.name ?? user.email;

  const signOut = (
    <form action={logout}>
      <button type="submit" className="icon-btn" aria-label="Sign out" title="Sign out"><IconLogout /></button>
    </form>
  );

  if (compact) return signOut;

  return (
    <div className="user-chip">
      <span className="avatar" aria-hidden="true">{initials(display)}</span>
      <div className="user-meta">
        <strong title={display}>{display}</strong>
        <span title={user.organizationName}>{user.organizationName} · {user.role === "ADMIN" ? "Admin" : "Member"}</span>
      </div>
      {signOut}
    </div>
  );
}

export function UserMenuFallback() {
  return (
    <div className="user-chip" aria-hidden="true">
      <span className="avatar skeleton" />
      <div className="user-meta"><div className="skeleton" style={{ height: 10, width: "70%" }} /><div className="skeleton" style={{ height: 8, width: "50%", marginTop: 6 }} /></div>
    </div>
  );
}
