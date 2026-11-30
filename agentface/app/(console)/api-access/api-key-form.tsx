"use client";

import { useActionState, useState } from "react";
import { createApiKey, type ApiKeyState } from "@/app/(console)/api-access/actions";
import { IconCheck } from "@/components/icons";

const initialState: ApiKeyState = {};

export function ApiKeyForm() {
  const [state, action, pending] = useActionState(createApiKey, initialState);
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(secret: string) {
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(secret);
    } catch {
      setCopied(null);
    }
  }

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2>Create a key</h2>
          <p>Registers a new agent with access to <code className="tag">read_internal_document</code> only. Permissions are managed server-side, never by the agent.</p>
        </div>
      </div>
      <div className="card-body">
        <form action={action} className="inline-form">
          <div className="field">
            <label htmlFor="agent-name">Agent name</label>
            <input className="input" id="agent-name" name="name" required minLength={2} maxLength={80} placeholder="e.g. Support assistant" autoComplete="off" aria-invalid={state.error ? true : undefined} />
          </div>
          <button className="btn btn-primary" type="submit" disabled={pending}>{pending ? "Creating…" : "Create key"}</button>
        </form>
        {state.error && <p className="field-error" role="alert" style={{ marginTop: 8 }}>{state.error}</p>}
        {state.secret && (
          <div className="alert alert-ok" role="status" style={{ marginTop: 16, display: "block" }}>
            <strong>Key created for {state.agentName}.</strong> You can copy it again any time from the list below.
            <div style={{ display: "flex", gap: 8, marginTop: 10, alignItems: "stretch" }}>
              <code className="kbd-secret" style={{ flex: 1 }}>{state.secret}</code>
              <button type="button" className="btn btn-secondary" style={{ height: "auto" }} onClick={() => copy(state.secret!)}>
                {copied === state.secret ? <><IconCheck size={14} /> Copied</> : "Copy"}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
