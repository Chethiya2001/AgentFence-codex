"use client";
import { useActionState } from "react";
import { signup } from "./actions";

export function SignupForm() {
  const [state, action, pending] = useActionState(signup, undefined);
  const err = (field: "name" | "email" | "organization" | "password" | "confirm") =>
    state?.errors?.[field]?.length ? <p className="formError" role="alert">{state.errors[field]!.join(" ")}</p> : null;
  return (
    <form action={action} className="authForm">
      <label htmlFor="name">Full name</label>
      <input id="name" name="name" autoComplete="name" required defaultValue={state?.values?.name} />
      {err("name")}
      <label htmlFor="email">Work email</label>
      <input id="email" name="email" type="email" autoComplete="email" required defaultValue={state?.values?.email} />
      {err("email")}
      <label htmlFor="organization">Organization</label>
      <input id="organization" name="organization" autoComplete="organization" required defaultValue={state?.values?.organization} />
      {err("organization")}
      <label htmlFor="password">Password</label>
      <input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} />
      {err("password")}
      <label htmlFor="confirm">Confirm password</label>
      <input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
      {err("confirm")}
      {state?.message && <p className="formError" role="alert">{state.message}</p>}
      <button className="primary" type="submit" disabled={pending}>{pending ? "Creating account…" : "Create account"}</button>
    </form>
  );
}
