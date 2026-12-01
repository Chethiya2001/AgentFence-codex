"use client";
import { useActionState } from "react";
import { Alert } from "@/components/ui";
import { signup } from "./actions";

type FieldName = "name" | "email" | "organization" | "password" | "confirm";

export function SignupForm() {
  const [state, action, pending] = useActionState(signup, undefined);
  const error = (field: FieldName) => state?.errors?.[field]?.join(" ");
  const errorFor = (field: FieldName) => {
    const message = error(field);
    return message ? <p className="field-error" id={`${field}-error`}>{message}</p> : null;
  };
  const a11y = (field: FieldName) => (error(field) ? { "aria-invalid": true, "aria-describedby": `${field}-error` } : {});

  return (
    <form action={action}>
      <div className="field-row">
        <div className="field">
          <label htmlFor="name">Full name</label>
          <input className="input" id="name" name="name" autoComplete="name" required autoFocus defaultValue={state?.values?.name} {...a11y("name")} />
          {errorFor("name")}
        </div>
        <div className="field">
          <label htmlFor="organization">Organization</label>
          <input className="input" id="organization" name="organization" autoComplete="organization" required defaultValue={state?.values?.organization} {...a11y("organization")} />
          {errorFor("organization")}
        </div>
      </div>
      <div className="field">
        <label htmlFor="email">Work email</label>
        <input className="input" id="email" name="email" type="email" autoComplete="email" required defaultValue={state?.values?.email} {...a11y("email")} />
        {errorFor("email")}
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input className="input" id="password" name="password" type="password" autoComplete="new-password" required minLength={8} {...a11y("password")} />
        {errorFor("password") ?? <p className="hint">At least 8 characters, including a letter and a number.</p>}
      </div>
      <div className="field">
        <label htmlFor="confirm">Confirm password</label>
        <input className="input" id="confirm" name="confirm" type="password" autoComplete="new-password" required {...a11y("confirm")} />
        {errorFor("confirm")}
      </div>
      {state?.message && <Alert tone="bad">{state.message}</Alert>}
      <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={pending}>{pending ? "Creating workspace…" : "Create workspace"}</button>
    </form>
  );
}
