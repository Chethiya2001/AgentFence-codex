"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  toggleAgentStatusAction,
  updateAgentPermissionsAction,
  type AgentPermissionsState,
} from "@/app/(console)/agents/actions";
import { AVAILABLE_PERMISSIONS } from "@/server/gateway/contracts";
import { Alert } from "@/components/ui";

export function AgentStatusButton({
  id,
  name,
  status,
}: {
  id: string;
  name: string;
  status: "ACTIVE" | "INACTIVE";
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const nextStatus = status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

  function onClick() {
    const prompt =
      nextStatus === "INACTIVE"
        ? `Deactivate ${name}? Its API keys will immediately fail gateway authentication.`
        : `Reactivate ${name}?`;
    if (!window.confirm(prompt)) return;
    setError(null);
    startTransition(async () => {
      const result = await toggleAgentStatusAction(id, nextStatus);
      if (!result.ok) setError(result.error ?? "Failed to update agent.");
      router.refresh();
    });
  }

  return (
    <div style={{ display: "grid", gap: 4, justifyItems: "end" }}>
      <button
        type="button"
        className={`btn btn-sm ${status === "ACTIVE" ? "btn-danger" : "btn-secondary"}`}
        onClick={onClick}
        disabled={pending}
      >
        {status === "ACTIVE" ? "Deactivate" : "Activate"}
      </button>
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}

export function AgentPermissionsEditor({
  id,
  permissions,
}: {
  id: string;
  permissions: string[];
}) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState<AgentPermissionsState, FormData>(
    async (prev, data) => {
      const next = await updateAgentPermissionsAction(prev, data);
      if (next.ok) setEditing(false);
      return next;
    },
    {},
  );

  if (!editing) {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        {permissions.length ? (
          <div className="tags">
            {permissions.map((p) => (
              <span className="tag" key={p}>
                {p}
              </span>
            ))}
          </div>
        ) : (
          <span className="muted">None</span>
        )}
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => setEditing(true)}
        >
          Edit
        </button>
      </div>
    );
  }

  return (
    <form action={action} style={{ display: "grid", gap: 8 }}>
      <input type="hidden" name="agentId" value={id} />
      <div className="tags">
        {AVAILABLE_PERMISSIONS.map((perm) => (
          <label
            key={perm}
            className="tag"
            style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}
          >
            <input
              type="checkbox"
              name="permissions"
              value={perm}
              defaultChecked={permissions.includes(perm)}
            />
            {perm}
          </label>
        ))}
      </div>
      <div className="row-actions" style={{ justifyContent: "flex-start" }}>
        <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(false)} disabled={pending}>
          Cancel
        </button>
      </div>
      {state.error && <Alert tone="bad">{state.error}</Alert>}
    </form>
  );
}
