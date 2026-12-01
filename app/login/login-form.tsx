"use client";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { Alert } from "@/components/ui";
import { login } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  const next = useSearchParams().get("next") ?? "/overview";
  return (
    <form action={action}>
      <input type="hidden" name="next" value={next} />
      <div className="field">
        <label htmlFor="email">Email</label>
        <input className="input" id="email" name="email" type="email" autoComplete="email" required autoFocus defaultValue={state?.email} aria-invalid={state?.error ? true : undefined} />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input className="input" id="password" name="password" type="password" autoComplete="current-password" required aria-invalid={state?.error ? true : undefined} />
      </div>
      {state?.error && <Alert tone="bad">{state.error}</Alert>}
      <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
