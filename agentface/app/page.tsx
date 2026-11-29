import Link from "next/link";
const cards = [
  [
    "Policy enforcement",
    "Default-deny authorization with deterministic policy precedence.",
  ],
  [
    "Human approvals",
    "Exact argument binding and approval expiry for sensitive actions.",
  ],
  [
    "Protected execution",
    "Registered adapters run only after the gateway authorizes them.",
  ],
];
export default function Home() {
  return (
    <main className="shell">
      <nav>
        <span className="brand">
          Agent<span>Fence</span>
        </span>
        <div>
          <Link href="/overview">Security console</Link>
          <a href="/api/health">Health</a>
        </div>
      </nav>
      <section className="hero">
        <p className="eyebrow">ENTERPRISE AI SECURITY GATEWAY</p>
        <h1>
          Every AI action must
          <br />
          earn permission.
        </h1>
        <p className="lede">
          AgentFence authenticates agents, applies deterministic policy,
          orchestrates human review, and controls access to protected enterprise
          tools.
        </p>
        <div className="actions">
          <Link className="primary" href="/overview">
            Open security console
          </Link>
          <a className="secondary" href="#integration">
            View integration
          </a>
        </div>
      </section>
      <section className="cards">
        {cards.map(([title, description], index) => (
          <article key={title}>
            <b>0{index + 1}</b>
            <h2>{title}</h2>
            <p>{description}</p>
          </article>
        ))}
      </section>
      <section id="integration" className="integration">
        <p className="eyebrow">GATEWAY API</p>
        <code>POST /api/v1/gateway/execute</code>
        <p>
          All decisions are auditable. Denied requests never invoke an adapter.
        </p>
      </section>
    </main>
  );
}
