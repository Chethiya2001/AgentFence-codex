"use client";

import { useActionState, useState } from "react";
import { addUserAction, editUserAction, userRowAction, type AddUserState, type EditUserState } from "./actions";
import { ConfirmButton } from "@/components/confirm-button";
import { CopySecret } from "@/components/copy-secret";
import { Alert, Badge } from "@/components/ui";

export function AddUserForm() {
  const [state, action, pending] = useActionState<AddUserState, FormData>(addUserAction, {});
  const err = (field: "name" | "email" | "role") => state.fieldErrors?.[field]?.join(" ");

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2>Add a member</h2>
          <p>Creates an account with a temporary password. Share it securely; they can change it in Settings.</p>
        </div>
      </div>
      <div className="card-body">
        <form action={action} className="inline-form" key={state.created?.email ?? "form"}>
          <div className="field">
            <label htmlFor="new-name">Name</label>
            <input className="input" id="new-name" name="name" required minLength={2} maxLength={100} autoComplete="off" aria-invalid={err("name") ? true : undefined} />
            {err("name") && <p className="field-error">{err("name")}</p>}
          </div>
          <div className="field">
            <label htmlFor="new-email">Email</label>
            <input className="input" id="new-email" name="email" type="email" required autoComplete="off" aria-invalid={err("email") ? true : undefined} />
            {err("email") && <p className="field-error">{err("email")}</p>}
          </div>
          <div className="field narrow">
            <label htmlFor="new-role">Role</label>
            <select className="select" id="new-role" name="role" defaultValue="CLIENT">
              <option value="CLIENT">Member</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>
          <button className="btn btn-primary" type="submit" disabled={pending}>{pending ? "Adding…" : "Add member"}</button>
        </form>
        {state.error && <div style={{ marginTop: 14 }}><Alert tone="bad">{state.error}</Alert></div>}
        {state.created && (
          <div className="alert alert-ok" role="status" style={{ marginTop: 16, display: "block" }}>
            <strong>{state.created.email} was added.</strong> Copy their temporary password now — it won’t be shown again.
            <CopySecret value={state.created.password} />
          </div>
        )}
      </div>
    </section>
  );
}

function EditUserForm({ user, onDone }: { user: RowUser; onDone: () => void }) {
  const [state, action, pending] = useActionState(async (prev: EditUserState, data: FormData) => {
    const next = await editUserAction(prev, data);
    if (next?.ok) onDone();
    return next;
  }, undefined);
  const err = (field: "name" | "email") => state?.fieldErrors?.[field]?.join(" ");

  return (
    <form action={action} className="inline-form" aria-label={`Edit ${user.email}`}>
      <input type="hidden" name="userId" value={user.id} />
      <div className="field">
        <label htmlFor={`edit-name-${user.id}`}>Name</label>
        <input className="input" id={`edit-name-${user.id}`} name="name" defaultValue={user.name} required minLength={2} maxLength={100} autoFocus aria-invalid={err("name") ? true : undefined} />
        {err("name") && <p className="field-error">{err("name")}</p>}
      </div>
      <div className="field">
        <label htmlFor={`edit-email-${user.id}`}>Email</label>
        <input className="input" id={`edit-email-${user.id}`} name="email" type="email" defaultValue={user.email} required aria-invalid={err("email") ? true : undefined} />
        {err("email") && <p className="field-error">{err("email")}</p>}
      </div>
      <button className="btn btn-primary" type="submit" disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
      {state?.error && <div style={{ flexBasis: "100%" }}><Alert tone="bad">{state.error}</Alert></div>}
    </form>
  );
}

type RowUser ={ id: string; name: string; email: string; role: "ADMIN" | "CLIENT"; joined: string; lastSeen: string | null };

export function UserRow({ user, isSelf, isLastAdmin, canManage }: { user: RowUser; isSelf: boolean; isLastAdmin: boolean; canManage: boolean }) {
  const [state, action, pending] = useActionState(userRowAction, undefined);
  const [editing, setEditing] = useState(false);
  const isAdmin = user.role === "ADMIN";

  return (
    <>
      <tr>
        <td className="primary">
          {user.name}{isSelf && <span className="you">You</span>}
          <span className="sub">{user.email}</span>
        </td>
        <td>{isAdmin ? <Badge tone="ok">Admin</Badge> : <Badge tone="neutral">Member</Badge>}</td>
        <td className="nowrap">{user.joined}</td>
        <td className="nowrap">{user.lastSeen ?? <span className="muted">Never</span>}</td>
        {canManage && (
        <td>
          <form action={action} className="row-actions" aria-busy={pending}>
            <input type="hidden" name="userId" value={user.id} />
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing((v) => !v)} aria-expanded={editing} disabled={pending}>
              {editing ? "Cancel" : "Edit"}
            </button>
            {isAdmin ? (
              <ConfirmButton
                className="btn btn-secondary btn-sm"
                name="intent"
                value="make-member"
                disabled={pending || isLastAdmin}
                title={isLastAdmin ? "The workspace needs at least one admin" : undefined}
                confirm={isSelf ? "Remove your own admin access? You will lose access to user management immediately." : `Change ${user.email} to a member?`}
              >
                Make member
              </ConfirmButton>
            ) : (
              <ConfirmButton className="btn btn-secondary btn-sm" name="intent" value="make-admin" disabled={pending} confirm={`Give ${user.email} admin access?`}>
                Make admin
              </ConfirmButton>
            )}
            {!isSelf && (
              <>
                <ConfirmButton className="btn btn-secondary btn-sm" name="intent" value="reset-password" disabled={pending} confirm={`Reset the password for ${user.email}? They will be signed out everywhere.`}>
                  Reset password
                </ConfirmButton>
                <ConfirmButton
                  className="btn btn-danger btn-sm"
                  name="intent"
                  value="remove"
                  disabled={pending || isLastAdmin}
                  confirm={`Remove ${user.email} from this workspace? This cannot be undone.`}
                >
                  Remove
                </ConfirmButton>
              </>
            )}
          </form>
        </td>
        )}
      </tr>
      {canManage && editing && (
        <tr className="notice-row">
          <td colSpan={5}>
            <EditUserForm user={user} onDone={() => setEditing(false)} />
          </td>
        </tr>
      )}
      {(state?.error || state?.password) && (
        <tr className="notice-row">
          <td colSpan={5}>
            {state.error && <Alert tone="bad">{state.error}</Alert>}
            {state.password && (
              <div className="alert alert-ok" role="status" style={{ display: "block" }}>
                <strong>New temporary password for {state.email}.</strong> Copy it now — it won’t be shown again.
                <CopySecret value={state.password} />
              </div>
            )}
          </td>
        </tr>
      )}
    </>
  );
}
