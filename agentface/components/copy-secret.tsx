"use client";
import { useState } from "react";
import { IconCheck } from "@/components/icons";

/** A one-time secret with a copy button. */
export function CopySecret({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="secret-row">
      <code className="kbd-secret">{value}</code>
      <button
        type="button"
        className="btn btn-secondary"
        onClick={async () => {
          try { await navigator.clipboard.writeText(value); setCopied(true); } catch { setCopied(false); }
        }}
      >
        {copied ? <><IconCheck size={14} /> Copied</> : "Copy"}
      </button>
    </div>
  );
}
