import Link from "next/link";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Logo />
        <nav className="site-nav" aria-label="Main">
          <Link className="nav-text hide-sm" href="/#how-it-works">How it works</Link>
          <Link className="nav-text hide-sm" href="/guide">Docs</Link>
          <ThemeToggle />
          <Link className="nav-text" href="/login">Sign in</Link>
          <Link className="btn btn-primary btn-sm" href="/signup">Get started</Link>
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
          <Link href="/login">Sign in</Link>
        </nav>
      </div>
    </footer>
  );
}
