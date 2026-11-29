import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
const steps = [
  [
    "01",
    "Check your posture",
    "Start in Overview to see gateway availability and policy decisions.",
  ],
  [
    "02",
    "Evaluate an action",
    "Send an agent request to evaluate. AgentFence validates it and makes a repeatable policy decision.",
  ],
  [
    "03",
    "Execute only when allowed",
    "Call execute with the same request. Denied requests never reach a protected adapter.",
  ],
  [
    "04",
    "Investigate results",
    "Use the returned request identifier to trace why an action was allowed, blocked, or sent for review.",
  ],
];
export default function Guide() {
  return (
    <main className="guide">
      <nav>
        <Link className="brand" href="/">
          Agent<span>Fence</span>
        </Link>
        <div>
          <Link href="/overview">Overview</Link>
          <ThemeToggle />
        </div>
      </nav>
      <header className="guideHero">
        <p className="eyebrow">GETTING STARTED</p>
        <h1>
          Secure every agent action
          <br />
          in four deliberate steps.
        </h1>
        <p>
          Use this workspace as an operations console and the gateway API as the
          enforcement point for your AI agents.
        </p>
      </header>
      <section className="guideSteps">
        {steps.map(([number, title, body]) => (
          <article key={number}>
            <span>{number}</span>
            <div>
              <h2>{title}</h2>
              <p>{body}</p>
            </div>
          </article>
        ))}
      </section>
      <section className="guidePanel">
        <div>
          <p className="eyebrow">LOCAL DEMO</p>
          <h2>Test a permitted document read</h2>
          <p>
            Start the app, then submit this request with the demo agent
            credential from Overview.
          </p>
        </div>
        <pre>{`POST /api/v1/gateway/execute\nAuthorization: Bearer af_demo_7ZrGm5CUhQpVYx9F\n\n{"toolId":"read_internal_document","arguments":{"documentId":"employee-handbook"},"idempotencyKey":"guide-demo-001"}`}</pre>
      </section>
    </main>
  );
}
