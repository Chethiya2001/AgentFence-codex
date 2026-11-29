import Link from "next/link";
import { SignupForm } from "./signup-form";

export const metadata = { title: "Create account | AgentFence" };

export default function SignupPage() {
  return (
    <main className="authShell">
      <section className="panel authCard">
        <Link href="/" className="brand">Agent<span>Fence</span></Link>
        <p className="eyebrow">SECURITY CONSOLE</p>
        <h1>Create account</h1>
        <SignupForm />
        <p className="authSwitch">
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      </section>
    </main>
  );
}
