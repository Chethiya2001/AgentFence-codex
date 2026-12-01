"use client";

import { useActionState, useState } from "react";
import { createApiKey, type ApiKeyState } from "@/app/(console)/api-access/actions";
import { IconCheck } from "@/components/icons";

const initialState: ApiKeyState = {};

export function ApiKeyForm({
  agents = [],
}: {
  agents?: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState(createApiKey, initialState);
  const [copied, setCopied] = useState<string | null>(null);
  const [selectedAgent, setSelectedAgent] = useState("");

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
          <p>
            Issue a credential for a new agent (defaults to <code className="tag">read_internal_document</code>) or attach a key to an existing agent.
          </p>
        </div>
      </div>
      <div className="card-body">
        <form action={action} className="inline-form">
          {agents.length > 0 && (
            <div className="field narrow">
              <label htmlFor="agent-select">Target agent</label>
              <select
                className="select"
                id="agent-select"
                name="agentId"
                value={selectedAgent}
                onChange={(e) => setSelectedAgent(e.target.value)}
              >
                <option value="">New agent…</option>
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
          )}
          {!selectedAgent && (
            <div className="field">
              <label htmlFor="agent-name">Agent name</label>
              <input
                className="input"
                id="agent-name"
                name="name"
                required
                minLength={2}
                maxLength={80}
                placeholder="e.g. Support assistant"
                autoComplete="off"
                aria-invalid={state.error ? true : undefined}
              />
            </div>
          )}
          <div className="field narrow">
            <label htmlFor="key-expiry">Expires</label>
            <select className="select" id="key-expiry" name="expiry" defaultValue="never">
              <option value="never">Never</option>
              <option value="30d">30 days</option>
              <option value="90d">90 days</option>
            </select>
          </div>
          <button className="btn btn-primary" type="submit" disabled={pending}>
            {pending ? "Creating…" : "Create key"}
          </button>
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
