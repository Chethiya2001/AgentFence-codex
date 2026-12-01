"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createPolicyAction,
  deletePolicyAction,
  simulatePolicyAction,
  togglePolicyAction,
  type PolicyFormState,
  type SimulateState,
} from "@/app/(console)/policies/actions";
import { AVAILABLE_PERMISSIONS, TOOL_IDS } from "@/server/gateway/contracts";
import { Alert, DecisionBadge } from "@/components/ui";

const initialCreate: PolicyFormState = {};
const initialSimulate: SimulateState = {};

export function CreatePolicyForm() {
  const [state, action, pending] = useActionState(createPolicyAction, initialCreate);
  const err = (field: keyof NonNullable<PolicyFormState["fieldErrors"]>) =>
    state.fieldErrors?.[field]?.join(" ");

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2>Create policy</h2>
          <p>Add a deterministic authorization rule for this workspace. Precedence: deny → require approval → allow → default deny.</p>
        </div>
      </div>
      <div className="card-body">
        <form action={action} className="inline-form" key={state.ok ?? "policy-form"}>
          <div className="field">
            <label htmlFor="policy-name">Name</label>
            <input className="input" id="policy-name" name="name" required minLength={2} maxLength={100} placeholder="e.g. Allow internal runbooks" />
            {err("name") && <p className="field-error">{err("name")}</p>}
          </div>
          <div className="field">
            <label htmlFor="policy-slug">Slug</label>
            <input className="input" id="policy-slug" name="slug" required minLength={2} maxLength={64} pattern="[a-z0-9-]+" placeholder="e.g. allow-internal-runbooks" />
            {err("slug") && <p className="field-error">{err("slug")}</p>}
          </div>
          <div className="field narrow">
            <label htmlFor="policy-effect">Effect</label>
            <select className="select" id="policy-effect" name="effect" defaultValue="ALLOW">
              <option value="ALLOW">Allow</option>
              <option value="REQUIRE_APPROVAL">Require approval</option>
              <option value="DENY">Deny</option>
            </select>
          </div>
          <div className="field narrow">
            <label htmlFor="policy-priority">Priority</label>
            <input className="input" id="policy-priority" name="priority" type="number" defaultValue={20} min={-1000} max={1000} />
          </div>
          <div className="field narrow">
            <label htmlFor="policy-tool">Tool</label>
            <select className="select" id="policy-tool" name="toolId" defaultValue="">
              <option value="">Any tool</option>
              {TOOL_IDS.map((tool) => (
                <option key={tool} value={tool}>{tool}</option>
              ))}
            </select>
          </div>
          <div className="field narrow">
            <label htmlFor="policy-classification">Classification</label>
            <select className="select" id="policy-classification" name="classification" defaultValue="">
              <option value="">Any</option>
              <option value="PUBLIC">PUBLIC</option>
              <option value="INTERNAL">INTERNAL</option>
              <option value="CONFIDENTIAL">CONFIDENTIAL</option>
            </select>
          </div>
          <div className="field narrow">
            <label htmlFor="policy-destination">Destination</label>
            <select className="select" id="policy-destination" name="destination" defaultValue="">
              <option value="">Any</option>
              <option value="INTERNAL">INTERNAL</option>
              <option value="EXTERNAL">EXTERNAL</option>
            </select>
          </div>
          <div className="field narrow">
            <label htmlFor="policy-permission">Required permission</label>
            <select className="select" id="policy-permission" name="requiredPermission" defaultValue="">
              <option value="">None</option>
              {AVAILABLE_PERMISSIONS.map((perm) => (
                <option key={perm} value={perm}>{perm}</option>
              ))}
            </select>
          </div>
          <button className="btn btn-primary" type="submit" disabled={pending}>
            {pending ? "Saving…" : "Add policy"}
          </button>
        </form>
        {state.error && <div style={{ marginTop: 14 }}><Alert tone="bad">{state.error}</Alert></div>}
        {state.ok && <div style={{ marginTop: 14 }}><Alert tone="ok">{state.ok}</Alert></div>}
      </div>
    </section>
  );
}

export function PolicyRowActions({ id, slug, enabled }: { id: string; slug: string; enabled: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onToggle() {
    setError(null);
    startTransition(async () => {
      const result = await togglePolicyAction(id);
      if (!result.ok) setError(result.error ?? "Failed to update policy.");
      router.refresh();
    });
  }

  function onDelete() {
    if (!window.confirm(`Delete policy "${slug}"? This takes effect immediately.`)) return;
    setError(null);
    startTransition(async () => {
      const result = await deletePolicyAction(id);
      if (!result.ok) setError(result.error ?? "Failed to delete policy.");
      router.refresh();
    });
  }

  return (
    <div style={{ display: "grid", gap: 4, justifyItems: "end" }}>
      <div className="row-actions">
        <button type="button" className="btn btn-secondary btn-sm" onClick={onToggle} disabled={pending}>
          {enabled ? "Disable" : "Enable"}
        </button>
        <button type="button" className="btn btn-danger btn-sm" onClick={onDelete} disabled={pending}>
          Delete
        </button>
      </div>
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}

export function PolicySimulator() {
  const [state, action, pending] = useActionState(simulatePolicyAction, initialSimulate);

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2>Policy simulator</h2>
          <p>Dry-run your enabled rules against a hypothetical context without executing any tool or writing an audit record.</p>
        </div>
      </div>
      <div className="card-body">
        <form action={action} className="inline-form">
          <div className="field narrow">
            <label htmlFor="sim-tool">Tool</label>
            <select className="select" id="sim-tool" name="toolId" defaultValue="read_internal_document">
              {TOOL_IDS.map((tool) => (
                <option key={tool} value={tool}>{tool}</option>
              ))}
            </select>
          </div>
          <div className="field narrow">
            <label htmlFor="sim-class">Classification</label>
            <select className="select" id="sim-class" name="classification" defaultValue="PUBLIC">
              <option value="PUBLIC">PUBLIC</option>
              <option value="INTERNAL">INTERNAL</option>
              <option value="CONFIDENTIAL">CONFIDENTIAL</option>
            </select>
          </div>
          <div className="field narrow">
            <label htmlFor="sim-dest">Destination</label>
            <select className="select" id="sim-dest" name="destination" defaultValue="INTERNAL">
              <option value="INTERNAL">INTERNAL</option>
              <option value="EXTERNAL">EXTERNAL</option>
            </select>
          </div>
          <div className="field">
            <label>Agent permissions</label>
            <div className="tags" style={{ paddingTop: 4 }}>
              {AVAILABLE_PERMISSIONS.map((perm) => (
                <label key={perm} className="tag" style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                  <input type="checkbox" name="permissions" value={perm} defaultChecked={perm === "documents:read"} />
                  {perm}
                </label>
              ))}
            </div>
          </div>
          <button className="btn btn-secondary" type="submit" disabled={pending}>
            {pending ? "Evaluating…" : "Simulate"}
          </button>
        </form>
        {state.error && <div style={{ marginTop: 14 }}><Alert tone="bad">{state.error}</Alert></div>}
        {state.result && (
          <div className="alert alert-info" role="status" style={{ marginTop: 14 }}>
            <div style={{ display: "grid", gap: 6 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <DecisionBadge decision={state.result.decision} />
                <span>{state.result.reason}</span>
              </div>
              {state.result.matchingPolicies.length > 0 && (
                <div className="tags">
                  {state.result.matchingPolicies.map((m) => (
                    <span key={m.id} className="tag">{m.id} (v{m.version})</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
