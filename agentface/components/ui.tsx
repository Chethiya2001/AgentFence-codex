import type { ReactNode } from "react";
import { IconAlert, IconCheck } from "@/components/icons";

type Tone = "ok" | "bad" | "warn" | "neutral";

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

const decisionMap = {
  ALLOW: ["ok", "Allowed"],
  DENY: ["bad", "Denied"],
  REQUIRE_APPROVAL: ["warn", "Needs approval"],
} as const;

export function DecisionBadge({ decision }: { decision: keyof typeof decisionMap }) {
  const [tone, label] = decisionMap[decision];
  return <Badge tone={tone}>{label}</Badge>;
}

const statusLabels: Record<string, [Tone, string]> = {
  EVALUATED: ["neutral", "Evaluated"],
  PENDING_APPROVAL: ["warn", "Awaiting review"],
  APPROVED: ["ok", "Approved"],
  REJECTED: ["bad", "Rejected"],
  EXPIRED: ["neutral", "Expired"],
  DENIED: ["bad", "Blocked"],
  EXECUTED: ["ok", "Executed"],
  PENDING: ["warn", "Pending"],
};

export function StatusBadge({ status }: { status: string }) {
  const [tone, label] = statusLabels[status] ?? (["neutral", status.toLowerCase().replace(/_/g, " ")] as [Tone, string]);
  return <Badge tone={tone}>{label}</Badge>;
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </header>
  );
}

export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      {icon && <div className="empty-icon">{icon}</div>}
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function Alert({ tone, children }: { tone: "ok" | "bad" | "warn" | "info"; children: ReactNode }) {
  return (
    <div className={`alert alert-${tone}`} role={tone === "bad" ? "alert" : "status"}>
      {tone === "ok" ? <IconCheck /> : <IconAlert />}
      <div>{children}</div>
    </div>
  );
}

/** Placeholder rows shown while a table streams in. */
export function TableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="card" aria-busy="true" aria-label="Loading">
      <table className="table">
        <thead><tr>{Array.from({ length: cols }, (_, i) => <th key={i}><div className="skeleton" style={{ height: 10, width: 60 }} /></th>)}</tr></thead>
        <tbody>
          {Array.from({ length: rows }, (_, r) => (
            <tr key={r}>{Array.from({ length: cols }, (_, c) => <td key={c}><div className="skeleton" style={{ height: 12, width: `${50 + ((r * 7 + c * 13) % 40)}%` }} /></td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const toolNames: Record<string, string> = {
  read_internal_document: "Read internal document",
  query_customer_database: "Query customer database",
  send_external_email: "Send external email",
};

export function ToolName({ id }: { id: string }) {
  return (
    <>
      {toolNames[id] ?? id}
      <span className="sub mono">{id}</span>
    </>
  );
}
