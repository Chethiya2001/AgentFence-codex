"use client";

import { useActionState } from "react";
import { changePasswordAction, renameOrganizationAction, revokeSessionsAction, updateProfileAction, type FormState } from "./actions";
import { IconCheck } from "@/components/icons";
import { Alert } from "@/components/ui";

function FieldError({ state, field }: { state: FormState; field: string }) {
  const message = state?.fieldErrors?.[field]?.join(" ");
  return message ? <p className="field-error" id={`${field}-error`}>{message}</p> : null;
}

const invalid = (state: FormState, field: string) =>
  state?.fieldErrors?.[field]?.length ? { "aria-invalid": true as const, "aria-describedby": `${field}-error` } : {};

function Footer({ state, pending, label, pendingLabel }: { state: FormState; pending: boolean; label: string; pendingLabel: string }) {
  return (
    <>
      {state?.error && <div style={{ marginTop: 14 }}><Alert tone="bad">{state.error}</Alert></div>}
      <div className="form-foot">
        <button className="btn btn-primary" type="submit" disabled={pending}>{pending ? pendingLabel : label}</button>
        {state?.ok && !pending && <span className="form-ok" role="status"><IconCheck size={14} />{state.ok}</span>}
      </div>
    </>
  );
}

export function ProfileForm({ name, email, role }: { name: string; email: string; role: string }) {
  const [state, action, pending] = useActionState(updateProfileAction, undefined);
  return (
    <form action={action}>
      <div className="field">
        <label htmlFor="profile-name">Full name</label>
        <input className="input" id="profile-name" name="name" defaultValue={name} required minLength={2} maxLength={100} autoComplete="name" {...invalid(state, "name")} />
        <FieldError state={state} field="name" />
      </div>
      <div className="field">
        <label htmlFor="profile-email">Email</label>
        <input className="input" id="profile-email" value={email} readOnly disabled />
        <p className="hint">Role: {role}. Ask an admin to change your email or role.</p>
      </div>
      <Footer state={state} pending={pending} label="Save profile" pendingLabel="Saving…" />
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, undefined);
  return (
    <form action={action} key={state?.ok ?? "password"}>
      <div className="field">
        <label htmlFor="current">Current password</label>
        <input className="input" id="current" name="current" type="password" required autoComplete="current-password" {...invalid(state, "current")} />
        <FieldError state={state} field="current" />
      </div>
      <div className="field">
        <label htmlFor="password">New password</label>
        <input className="input" id="password" name="password" type="password" required minLength={8} autoComplete="new-password" {...invalid(state, "password")} />
        <FieldError state={state} field="password" />
        {!state?.fieldErrors?.password && <p className="hint">At least 8 characters, including a letter and a number.</p>}
      </div>
      <div className="field">
        <label htmlFor="confirm">Confirm new password</label>
        <input className="input" id="confirm" name="confirm" type="password" required autoComplete="new-password" {...invalid(state, "confirm")} />
        <FieldError state={state} field="confirm" />
      </div>
      <Footer state={state} pending={pending} label="Change password" pendingLabel="Updating…" />
    </form>
  );
}

export function SessionsForm({ disabled }: { disabled: boolean }) {
  const [state, action, pending] = useActionState(revokeSessionsAction, undefined);
  return (
    <form action={action}>
      <div className="form-foot" style={{ marginTop: 0 }}>
        <button className="btn btn-secondary" type="submit" disabled={pending || disabled}>{pending ? "Signing out…" : "Sign out other sessions"}</button>
        {state?.ok && !pending && <span className="form-ok" role="status"><IconCheck size={14} />{state.ok}</span>}
      </div>
    </form>
  );
}

export function OrganizationForm({ name, canEdit }: { name: string; canEdit: boolean }) {
  const [state, action, pending] = useActionState(renameOrganizationAction, undefined);
  return (
    <form action={action}>
      <div className="field">
        <label htmlFor="organization">Organization name</label>
        <input className="input" id="organization" name="organization" defaultValue={name} required minLength={2} maxLength={100} disabled={!canEdit} {...invalid(state, "organization")} />
        <FieldError state={state} field="organization" />
      </div>
      {canEdit && <Footer state={state} pending={pending} label="Save" pendingLabel="Saving…" />}
    </form>
  );
}
