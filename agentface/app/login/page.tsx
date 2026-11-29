import { Suspense } from "react";
import Link from "next/link";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in | AgentFence" };

export default function LoginPage() {
  return (
    <main className="authShell">
      <section className="panel authCard">
        <Link href="/" className="brand">Agent<span>Fence</span></Link>
        <p className="eyebrow">SECURITY CONSOLE</p>
        <h1>Sign in</h1>
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
        <p className="authSwitch">
          New to AgentFence? <Link href="/signup">Create an account</Link>
        </p>
      </section>
    </main>
  );
}
