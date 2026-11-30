import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { IconArrowRight, IconCheck, IconFingerprint, IconLock, IconPolicy } from "@/components/icons";
import { DecisionBadge } from "@/components/ui";

const sample = [
  { decision: "ALLOW", tool: "read_internal_document", agent: "Research assistant", reason: "Read public documents" },
  { decision: "REQUIRE_APPROVAL", tool: "send_external_email", agent: "Outreach agent", reason: "Review external email" },
  { decision: "DENY", tool: "send_external_email", agent: "Research assistant", reason: "Block confidential external transfer" },
  { decision: "ALLOW", tool: "query_customer_database", agent: "Support agent", reason: "Read customer records" },
] as const;

const features = [
  { icon: IconFingerprint, title: "Verified agent identity", body: "Each call carries a revocable API key. Keys are hashed at rest, and revoked or expired keys fail immediately." },
  { icon: IconPolicy, title: "Policy the model can’t argue with", body: "Rules are evaluated in code, outside the LLM. No match means deny, and an explicit deny always wins." },
  { icon: IconLock, title: "Approval bound to exact arguments", body: "Sensitive actions wait for a human. An approval covers only the request that was reviewed — nothing else." },
];

const steps = [
  ["Authenticate", "The bearer key is resolved to a registered, active agent."],
  ["Normalize", "Arguments are validated and canonicalized, then hashed."],
  ["Evaluate", "Policies run against trusted, server-derived context."],
  ["Review", "If a policy requires it, a person approves or rejects."],
  ["Execute & record", "Only the evaluated arguments reach the tool. Every step is audited."],
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="container">
        <section className="hero">
          <div>
            <span className="pill-note"><b>Gateway</b> For teams shipping AI agents with tool access</span>
            <h1>Every agent tool call, authorized before it runs.</h1>
            <p className="lede">
              AgentFence sits between your AI agents and the systems they touch. It verifies who is calling, applies
              your policies deterministically, routes risky actions to a human, and records why each decision was made.
            </p>
            <div className="cta">
              <Link className="btn btn-primary btn-lg" href="/signup">Create a workspace</Link>
              <Link className="btn btn-secondary btn-lg" href="/guide">Read the docs</Link>
            </div>
          </div>

          <div className="card preview" aria-label="Example decision log">
            <div className="preview-bar">
              <span className="dots" aria-hidden="true"><i /><i /><i /></span>
              <span>Example · Requests</span>
              <span style={{ width: 39 }} />
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Decision</th><th>Tool</th><th>Matched policy</th></tr></thead>
                <tbody>
                  {sample.map((row, i) => (
                    <tr key={i}>
                      <td><DecisionBadge decision={row.decision} /></td>
                      <td className="primary"><code>{row.tool}</code><span className="sub">{row.agent}</span></td>
                      <td>{row.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="section" aria-labelledby="why">
          <div className="section-head">
            <span className="kicker">Enforcement, not prompting</span>
            <h2 id="why">Guardrails that live outside the model</h2>
            <p>System prompts can be talked around. AgentFence makes the decision in your infrastructure, so an agent can only do what you’ve explicitly allowed.</p>
          </div>
          <div className="features">
            {features.map(({ icon: Icon, title, body }) => (
              <article className="feature" key={title}>
                <span className="feature-icon"><Icon /></span>
                <h3>{title}</h3>
                <p>{body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section" id="how-it-works" aria-labelledby="how">
          <div className="section-head">
            <span className="kicker">Request lifecycle</span>
            <h2 id="how">What happens on every call</h2>
          </div>
          <ol className="flow">
            {steps.map(([title, body]) => (
              <li key={title}><h3>{title}</h3><p>{body}</p></li>
            ))}
          </ol>
        </section>

        <section className="section" aria-labelledby="integrate">
          <div className="split">
            <div className="section-head" style={{ marginBottom: 0 }}>
              <span className="kicker">Integration</span>
              <h2 id="integrate">One HTTP call in front of each tool</h2>
              <p>Point your agent’s tool layer at the gateway instead of the tool. You get a decision back, and the tool only runs when it’s allowed.</p>
              <ul className="checklist">
                {["Idempotent: retrying a request returns the original decision", "Clear status codes: 200 allowed, 202 needs approval, 403 denied", "Works with any agent framework or language"].map((item) => (
                  <li key={item}><IconCheck size={15} />{item}</li>
                ))}
              </ul>
              <Link className="link" href="/guide#quickstart" style={{ display: "inline-flex", alignItems: "center", gap: 6, marginTop: 16 }}>View the quickstart <IconArrowRight size={14} /></Link>
            </div>
            <div>
              <div className="code-label"><span>Request</span><span className="mono">POST /api/v1/gateway/execute</span></div>
              <pre className="code-block">{`curl -X POST https://your-host/api/v1/gateway/execute \\
  -H "Authorization: Bearer $AGENTFENCE_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "toolId": "read_internal_document",
    "arguments": { "documentId": "employee-handbook" },
    "idempotencyKey": "req_8f2c1a"
  }'`}</pre>
              <div className="code-label" style={{ marginTop: 16 }}><span>Response</span><span className="mono">200 OK</span></div>
              <pre className="code-block">{`{
  "requestId": "cm4x…",
  "decision": "ALLOW",
  "status": "EXECUTED",
  "result": { "document": "Employee handbook" }
}`}</pre>
            </div>
          </div>
        </section>

        <section className="card cta-band" aria-labelledby="start">
          <div>
            <h2 id="start">Put a gate in front of your agents</h2>
            <p>Create a workspace, issue a key, and send your first protected request in a few minutes.</p>
          </div>
          <div className="cta">
            <Link className="btn btn-primary btn-lg" href="/signup">Get started</Link>
            <Link className="btn btn-secondary btn-lg" href="/login">Sign in</Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
