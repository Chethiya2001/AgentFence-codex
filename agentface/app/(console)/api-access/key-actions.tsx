"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { deleteApiKey, revealApiKey, revokeApiKey, type KeyActionResult } from "./actions";
import { IconCheck } from "@/components/icons";

type Props = { id: string; agentName: string; hint: string | null; canReveal: boolean; isActive: boolean; isAdmin: boolean };

/** Key column + row actions. The plaintext key is fetched only on demand and never embedded in the page. */
export function KeyCell({ hint, revealed }: { hint: string | null; revealed: string | null }) {
  if (revealed) return <code className="key-value">{revealed}</code>;
  return hint ? <code>{hint}</code> : <span className="muted">Not recoverable</span>;
}

export function KeyRow({ id, agentName, hint, canReveal, isActive, isAdmin, children }: Props & { children: ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [revealed, setRevealed] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function fetchSecret() {
    if (revealed) return revealed;
    const result = await revealApiKey(id);
    if (!result.ok) { setError(result.error); return null; }
    return result.secret ?? null;
  }

  function run(task: () => Promise<void>) {
    setError(null);
    startTransition(task);
  }

  const copy = () => run(async () => {
    const secret = await fetchSecret();
    if (!secret) return;
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setRevealed(secret); // clipboard blocked: show it so it can be copied by hand
      setError("Clipboard access was blocked — the key is shown so you can copy it manually.");
    }
  });

  const toggle = () => run(async () => {
    if (revealed) { setRevealed(null); return; }
    const secret = await fetchSecret();
    if (secret) setRevealed(secret);
  });

  const mutate = (action: (id: string) => Promise<KeyActionResult>, message: string) => {
    if (!window.confirm(message)) return;
    run(async () => {
      const result = await action(id);
      if (!result.ok) setError(result.error);
      setRevealed(null);
      router.refresh();
    });
  };

  return (
    <>
      <tr aria-busy={pending}>
        <td className="primary">{agentName}<span className="sub mono">{id}</span></td>
        <td className="key-cell"><KeyCell hint={hint} revealed={revealed} /></td>
        {children}
        <td>
          <div className="row-actions">
            {canReveal && (
              <>
                <button type="button" className="btn btn-secondary btn-sm" onClick={copy} disabled={pending}>
                  {copied ? <><IconCheck size={13} /> Copied</> : "Copy"}
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={toggle} disabled={pending} aria-pressed={Boolean(revealed)}>
                  {revealed ? "Hide" : "Show"}
                </button>
              </>
            )}
            {isAdmin && isActive && (
              <button type="button" className="btn btn-danger btn-sm" disabled={pending} onClick={() => mutate(revokeApiKey, `Revoke the key for ${agentName}? Calls using it will fail immediately. The record stays in the list.`)}>
                Revoke
              </button>
            )}
            {isAdmin && (
              <button type="button" className="btn btn-danger btn-sm" disabled={pending} onClick={() => mutate(deleteApiKey, `Permanently delete this key for ${agentName}? ${isActive ? "It stops working immediately. " : ""}This cannot be undone; the agent and its request history are kept.`)}>
                Delete
              </button>
            )}
          </div>
        </td>
      </tr>
      {error && (
        <tr className="notice-row">
          <td colSpan={6}><div className="alert alert-bad" role="alert">{error}</div></td>
        </tr>
      )}
    </>
  );
}
