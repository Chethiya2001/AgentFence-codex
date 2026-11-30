import Link from "next/link";
const safeguards = [
  [
    "Verified identity",
    "Every gateway request starts with a server-verified agent credential.",
  ],
  [
    "Deterministic policy",
    "Default deny applies when no matching allow policy exists; deny always wins.",
  ],
  [
    "Bounded execution",
    "The gateway executes only the normalized request it evaluated and recorded.",
  ],
];

const steps = [
  ["01", "Create a workspace", "Register your organization and sign in to the security console."],
  ["02", "Issue an API key", "Create a revocable agent credential from API access. The secret is shown once."],
  ["03", "Send a protected action", "Call the gateway with an idempotency key and receive an allow, deny, or review decision."],
  ["04", "Investigate and approve", "Use the console to inspect requests, audit events, policies, and pending reviews."],
];
export default function Home() {
  return (
    <main className="shell">
      <nav>
        <span className="brand">
          Agent<span>Fence</span>
        </span>
        <div>
          <Link href="/login">Sign in</Link>
          <Link href="/signup">Start free</Link>
        </div>
      </nav>
      <section className="landingHero">
        <div>
          <p className="eyebrow">SECURITY LAYER FOR AI AGENTS</p>
          <h1>Give agents access.<br /><span>Keep control.</span></h1>
          <p className="lede">AgentFence is the enforcement gateway between your AI agents and protected tools. Authenticate every call, apply deterministic policy, and retain decision evidence.</p>
          <div className="actions">
            <Link className="primary" href="/signup">Create workspace</Link>
            <a className="secondary" href="#how-it-works">See how it works</a>
          </div>
          <p className="heroNote">Start with a safe, mock document-read integration. No card required.</p>
        </div>
        <section className="requestPreview" aria-label="Example gateway decision">
          <div className="previewTop"><span>LIVE DECISION PREVIEW</span><span className="previewDot">● POLICY EVALUATED</span></div>
          <div className="requestLine"><span>POST</span><code>/api/v1/gateway/execute</code></div>
          <pre>{`{
  "toolId": "read_internal_document",
  "arguments": { "documentId": "employee-handbook" },
  "idempotencyKey": "req_01"
}`}</pre>
          <div className="decisionResult"><div><small>DECISION</small><strong>ALLOW</strong></div><div><small>EXECUTION</small><strong>RECORDED</strong></div></div>
          <p>Identity → policy → audit → protected adapter</p>
        </section>
      </section>
      <section className="landingSection" aria-labelledby="safeguards-title">
        <div className="sectionHeading"><p className="eyebrow">ENFORCEMENT, NOT PROMPTS</p><h2 id="safeguards-title">Security decisions your agent cannot override.</h2></div>
        <div className="cards">
        {safeguards.map(([title, description], index) => (
          <article key={title}>
            <b>0{index + 1}</b>
            <h2>{title}</h2>
            <p>{description}</p>
          </article>
        ))}
        </div>
      </section>
      <section id="how-it-works" className="integration landingSection">
        <div className="sectionHeading"><p className="eyebrow">FROM SIGNUP TO SECURE REQUEST</p><h2>A practical path to your first protected call.</h2></div>
        <ol className="workflow">{steps.map(([number, title, body]) => <li key={number}><b>{number}</b><h3>{title}</h3><p>{body}</p></li>)}</ol>
      </section>
      <section className="landingCta">
        <div><p className="eyebrow">READY TO INTEGRATE</p><h2>Start with a key. Grow into policy-controlled automation.</h2><p>Use the developer console to issue, inspect, and revoke client credentials.</p></div>
        <div className="actions"><Link className="primary" href="/signup">Create workspace</Link><Link className="secondary" href="/login">Sign in</Link></div>
      </section>
    </main>
  );
}
