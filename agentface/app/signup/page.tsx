import Link from "next/link";
import { AuthShell } from "@/components/auth-shell";
import { SignupForm } from "./signup-form";

export const metadata = { title: "Create account · AgentFence" };

export default function SignupPage() {
  return (
    <AuthShell title="Create your workspace" subtitle="Set up your organization and start routing agent tool calls through the gateway." footer={<>Already have an account? <Link className="link" href="/login">Sign in</Link></>}>
      <SignupForm />
    </AuthShell>
  );
}
