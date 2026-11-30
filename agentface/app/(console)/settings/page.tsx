import { Suspense } from "react";
import { requireUser } from "@/server/auth/session";
import { db } from "@/server/database/client";
import { PageHeader } from "@/components/ui";
import { OrganizationForm, PasswordForm, ProfileForm, SessionsForm } from "./settings-forms";

export const metadata = { title: "Settings · AgentFence" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Manage your account and workspace." />
      <Suspense fallback={<div className="card" style={{ height: 420 }} aria-busy="true" />}>
        <SettingsContent />
      </Suspense>
    </>
  );
}

async function SettingsContent() {
  const user = await requireUser("/settings");
  const sessions = await db.session.count({ where: { userId: user.id, expiresAt: { gt: new Date() } } });
  const isAdmin = user.role === "ADMIN";

  return (
    <div className="settings">
      <section className="card">
        <div className="settings-section">
          <div><h2>Profile</h2><p>How you appear to others in this workspace.</p></div>
          <ProfileForm name={user.name ?? ""} email={user.email} role={isAdmin ? "Admin" : "Member"} />
        </div>
        <div className="settings-section">
          <div><h2>Password</h2><p>Changing your password signs you out of all other sessions.</p></div>
          <PasswordForm />
        </div>
        <div className="settings-section">
          <div><h2>Sessions</h2><p>You are signed in on {sessions} device{sessions === 1 ? "" : "s"}, including this one.</p></div>
          <SessionsForm disabled={sessions <= 1} />
        </div>
      </section>

      <section className="card">
        <div className="settings-section">
          <div><h2>Organization</h2><p>{isAdmin ? "Shown across the console for every member." : "Only admins can rename the organization."}</p></div>
          <OrganizationForm name={user.organizationName} canEdit={isAdmin} />
        </div>
      </section>
    </div>
  );
}
