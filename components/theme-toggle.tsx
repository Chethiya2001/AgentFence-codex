"use client";
import { IconMoon, IconSun } from "@/components/icons";

/**
 * Stateless: the icon shown is driven by CSS from <html data-theme>, so the
 * server and client render identical markup (no hydration mismatch).
 */
export function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("agentfence-theme", next); } catch {}
  }

  return (
    <button type="button" className="icon-btn theme-toggle" onClick={toggle} aria-label="Toggle color theme" title="Toggle color theme">
      <IconMoon className="moon" />
      <IconSun className="sun" />
    </button>
  );
}
