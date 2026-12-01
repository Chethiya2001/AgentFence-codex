import { Suspense, type ReactNode } from "react";
import { ConsoleNav } from "@/components/console-sidebar";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { RoleAwareNav, UserMenu, UserMenuFallback } from "@/components/user-menu";

/**
 * Static console chrome. The session read lives inside <Suspense> so the shell
 * prerenders and navigations between console pages stay instant. Each page
 * still enforces authentication itself via requireUser().
 */
export default function ConsoleLayout({ children }: { children: ReactNode }) {
  return (
    <div className="console">
      <aside className="sidebar">
        <div className="sidebar-top">
          <Logo href="/overview" />
          <div className="mobile-bar">
            <ThemeToggle />
            <Suspense fallback={null}><UserMenu compact /></Suspense>
          </div>
        </div>
        <Suspense fallback={<ConsoleNav />}><RoleAwareNav /></Suspense>
        <div className="sidebar-footer">
          <div style={{ display: "flex", justifyContent: "flex-end", padding: "0 4px 6px" }}><ThemeToggle /></div>
          <Suspense fallback={<UserMenuFallback />}><UserMenu /></Suspense>
        </div>
      </aside>
      <main className="main">
        <div className="page">{children}</div>
      </main>
    </div>
  );
}
