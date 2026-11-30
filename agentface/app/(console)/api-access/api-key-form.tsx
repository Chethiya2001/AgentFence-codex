"use client";

import { useActionState } from "react";
import { createApiKey, type ApiKeyState } from "@/app/api-access/actions";

const initialState: ApiKeyState = {};

export function ApiKeyForm() {
  const [state, action, pending] = useActionState(createApiKey, initialState);
  return <section className="panel apiKeyPanel"><h2>Create a test API key</h2><p>Creates an active agent limited to <code>read_internal_document</code>. The key is shown once; copy it now and keep it outside source control.</p><form action={action} className="apiKeyForm"><label htmlFor="agent-name">Agent name</label><input id="agent-name" name="name" required minLength={2} maxLength={80} placeholder="My application agent" /><button className="primary" type="submit" disabled={pending}>{pending ? "Creating…" : "Create API key"}</button></form>{state.error && <p className="formError" role="alert">{state.error}</p>}{state.secret && <div className="secretNotice" role="status"><strong>Copy this key now for {state.agentName}.</strong><code>{state.secret}</code><p>It will not be displayed again. Revoke it immediately if it is exposed.</p></div>}</section>;
}
