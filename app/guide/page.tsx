import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { Alert, DecisionBadge } from "@/components/ui";
import { siteUrl } from "@/server/site-url";

export const metadata = { title: "Documentation · AgentFence" };

const toc = [
  ["quickstart", "Quickstart"],
  ["endpoints", "Endpoints"],
  ["responses", "Decisions & status codes"],
  ["approvals", "Approvals"],
  ["roles", "Roles & access"],
  ["tools", "Available tools"],
  ["idempotency", "Idempotency"],
];

const tools = [
  ["read_internal_document", "documents:read", "Returns a document from the internal knowledge base."],
  ["query_customer_database", "customers:read", "Looks up customer records. Classified as confidential."],
  ["send_external_email", "email:send", "Queues an email to an external recipient (mock outbox)."],
];

export default function GuidePage() {
  return (
    <>
      <SiteHeader />
      <div className="container docs">
        <aside className="docs-toc" aria-label="On this page">
          <p>On this page</p>
          {toc.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
        </aside>

        <article className="prose">
          <h1>Gateway documentation</h1>
          <p className="lede">Route every agent tool call through AgentFence. The gateway authenticates the agent, evaluates your policies, holds sensitive actions for review, and records the outcome.</p>

          <h2 id="quickstart">Quickstart</h2>
          <ol>
            <li><Link className="link" href="/signup">Create a workspace</Link> and sign in to the console.</li>
            <li>Open <Link className="link" href="/api-access">API keys</Link> and create a key. You can copy it again from the same page whenever you need it.</li>
            <li>Store it in your agent’s environment, for example as <code>AGENTFENCE_KEY</code>.</li>
            <li>Call <code>evaluate</code> to preview a decision, or <code>execute</code> to run the tool when allowed.</li>
          </ol>
          <pre className="code-block">{`curl -X POST ${siteUrl()}/api/v1/gateway/execute \\
  -H "Authorization: Bearer $AGENTFENCE_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "toolId": "read_internal_document",
    "arguments": { "documentId": "employee-handbook" },
    "idempotencyKey": "my-first-request-001"
  }'`}</pre>
          <p>The request then appears under <Link className="link" href="/requests">Requests</Link> and in the <Link className="link" href="/audit">Audit log</Link>.</p>

          <h2 id="endpoints">Endpoints</h2>
          <p>Both endpoints accept the same JSON body and require <code>Authorization: Bearer &lt;key&gt;</code>.</p>
          <div className="card">
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Endpoint</th><th>Purpose</th></tr></thead>
                <tbody>
                  <tr><td className="primary nowrap"><code>POST /api/v1/gateway/evaluate</code></td><td>Records the request and returns the policy decision. Never runs the tool.</td></tr>
                  <tr><td className="primary nowrap"><code>POST /api/v1/gateway/execute</code></td><td>Evaluates, then runs the tool only if allowed or approved.</td></tr>
                  <tr><td className="primary nowrap"><code>GET /api/health</code></td><td>Unauthenticated liveness check.</td></tr>
                </tbody>
              </table>
            </div>
          </div>
          <h3>Request body</h3>
          <div className="card">
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Field</th><th>Type</th><th>Description</th></tr></thead>
                <tbody>
                  <tr><td className="primary"><code>toolId</code></td><td>string</td><td>One of the <a className="link" href="#tools">available tools</a>.</td></tr>
                  <tr><td className="primary"><code>arguments</code></td><td>object</td><td>Tool arguments. Normalized (keys sorted) before evaluation.</td></tr>
                  <tr><td className="primary"><code>idempotencyKey</code></td><td>string</td><td>8–128 characters, unique per agent. See <a className="link" href="#idempotency">idempotency</a>.</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <h2 id="responses">Decisions & status codes</h2>
          <p>Policies are evaluated in a fixed order of precedence: a matching deny wins, then require-approval, then allow. If nothing matches, the request is denied.</p>
          <div className="card">
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Decision</th><th><code>execute</code> response</th><th>Meaning</th></tr></thead>
                <tbody>
                  <tr><td><DecisionBadge decision="ALLOW" /></td><td className="nowrap"><code>200</code></td><td>The tool ran. Its output is in <code>result</code>.</td></tr>
                  <tr><td><DecisionBadge decision="REQUIRE_APPROVAL" /></td><td className="nowrap"><code>202</code></td><td>Held for review. Retry with the same idempotency key after approval.</td></tr>
                  <tr><td><DecisionBadge decision="DENY" /></td><td className="nowrap"><code>403</code></td><td>Blocked by policy or missing permission. The tool never ran.</td></tr>
                </tbody>
              </table>
            </div>
          </div>
          <p>Errors: <code>400</code> for a malformed body or invalid tool arguments, <code>401</code> for a missing, invalid, expired or revoked key, <code>409</code> if an idempotency key is reused with different parameters, and <code>429</code> when rate limited.</p>

          <h2 id="approvals">Approvals</h2>
          <p>When a policy requires approval, the request waits in the <Link className="link" href="/approvals">Approvals</Link> queue for anyone in your workspace to review. An approval is bound to the exact normalized arguments that were reviewed and expires after 15 minutes. Agents can never approve their own requests — only signed-in people can.</p>
          <Alert tone="info">After approval, call <code>execute</code> again with the <strong>same</strong> idempotency key. A new key creates a new request that must be reviewed again.</Alert>

          <h2 id="roles">Roles & access</h2>
          <p>Each workspace member is either an <strong>admin</strong> or a <strong>member</strong>. The person who creates the workspace is its first admin, and a workspace always keeps at least one.</p>
          <div className="card">
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Capability</th><th>Member</th><th>Admin</th></tr></thead>
                <tbody>
                  {[
                    ["View requests, approvals, audit log, agents and policies", true, true],
                    ["Update own profile, password and sessions", true, true],
                    ["Approve or reject held requests", true, true],
                    ["Copy active API keys", true, true],
                    ["Create, revoke and delete API keys", true, true],
                    ["See everyone in the workspace", true, true],
                    ["Add, edit, remove and change roles of users; reset passwords", false, true],
                    ["Rename the organization", true, true],
                  ].map(([label, member, admin]) => (
                    <tr key={String(label)}><td>{label}</td><td>{member ? "Yes" : "—"}</td><td>{admin ? "Yes" : "—"}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p>All of these checks are enforced on the server and every administrative change is written to the audit log.</p>

          <h2 id="tools">Available tools</h2>
          <p>The current release ships with safe mock adapters — no real email is sent and no customer system is modified.</p>
          <div className="card">
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Tool ID</th><th>Permission</th><th>Description</th></tr></thead>
                <tbody>
                  {tools.map(([id, permission, description]) => (
                    <tr key={id}><td className="primary nowrap"><code>{id}</code></td><td className="nowrap"><span className="tag">{permission}</span></td><td>{description}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <h2 id="idempotency">Idempotency</h2>
          <p>Each request is stored under the pair <em>(agent, idempotencyKey)</em>. Sending the same key again returns the original stored decision instead of creating a new request, and a request that has already executed is not executed a second time. Use a fresh key for each distinct action.</p>
        </article>
      </div>
      <SiteFooter />
    </>
  );
}
