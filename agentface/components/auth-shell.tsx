import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="auth">
      <header className="auth-top">
        <Logo />
        <ThemeToggle />
      </header>
      <main className="auth-main">
        <section className="auth-card">
          <h1>{title}</h1>
          <p>{subtitle}</p>
          <div className="card card-body">{children}</div>
          <div className="auth-switch">{footer}</div>
        </section>
      </main>
      <footer className="auth-foot">Agent credentials and console sessions are stored hashed. Never share your password.</footer>
    </div>
  );
}
