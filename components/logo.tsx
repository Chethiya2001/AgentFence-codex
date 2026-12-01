import Link from "next/link";

/** Fence mark: three posts joined by two rails. */
export function LogoMark({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="0.75" y="0.75" width="18.5" height="18.5" rx="5" fill="currentColor" />
      <g stroke="var(--bg)" strokeWidth="1.6" strokeLinecap="round">
        <path d="M6 5.5v9M10 4.5v10M14 5.5v9" />
        <path d="M4.5 8.5h11M4.5 12h11" opacity=".75" />
      </g>
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="logo" aria-label="AgentFence home">
      <LogoMark />
      <span>AgentFence</span>
    </Link>
  );
}
