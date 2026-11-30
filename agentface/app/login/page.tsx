import { Suspense } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { RedirectIfSignedIn } from "@/components/redirect-if-signed-in";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in · AgentFence" };

export default function LoginPage() {
  return (
    <AuthShell title="Sign in to AgentFence" subtitle="Welcome back. Enter your details to open the console." footer={<>New to AgentFence? <Link className="link" href="/signup">Create an account</Link></>}>
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
      <Suspense fallback={null}><RedirectIfSignedIn /></Suspense>
    </AuthShell>
  );
}
