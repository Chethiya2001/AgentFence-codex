import { Suspense } from "react";
import Link from "next/link";
import { initials } from "@/components/format";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { getCurrentUser } from "@/server/auth/session";

/** Right side of the public header; reflects the session, so it streams in. */
async function HeaderAccount() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <>
        <Link className="nav-text" href="/login">Sign in</Link>
        <Link className="btn btn-primary btn-sm" href="/signup">Get started</Link>
      </>
    );
  }
  const display = user.name ?? user.email;
  return (
    <>
      <Link className="btn btn-primary btn-sm" href="/overview">Open console</Link>
      <Link href="/settings" className="avatar header-avatar" title={`${display} · ${user.organizationName}`} aria-label="Account settings">{initials(display)}</Link>
    </>
  );
}

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Logo />
        <nav className="site-nav" aria-label="Main">
          <Link className="nav-text hide-sm" href="/#how-it-works">How it works</Link>
          <Link className="nav-text hide-sm" href="/guide">Docs</Link>
          <ThemeToggle />
          <Suspense fallback={<span className="header-account-placeholder" aria-hidden="true" />}>
            <HeaderAccount />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <span>AgentFence</span>
        <nav aria-label="Footer">
          <Link href="/guide">Documentation</Link>
          <Link href="/api/health">Status</Link>
          <Link href="/overview">Console</Link>
        </nav>
      </div>
    </footer>
  );
}
