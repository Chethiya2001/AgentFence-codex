import Link from "next/link";

const navigation = [
  { href: "/overview", label: "Overview" },
  { href: "/agents", label: "Agents" },
  { href: "/api-access", label: "API access" },
  { href: "/policies", label: "Policies" },
  { href: "/requests", label: "Requests" },
  { href: "/approvals", label: "Approvals" },
  { href: "/audit", label: "Audit" },
];

export function ConsoleSidebar({ active }: { active: string }) {
  return (
    <aside>
      <Link className="brand" href="/">Agent<span>Fence</span></Link>
      <p>SECURITY OPERATIONS</p>
      <nav className="consoleNav" aria-label="Security console">
        {navigation.map((item) => <Link className={item.href === active ? "active" : ""} href={item.href} key={item.href}>{item.label}</Link>)}
      </nav>
    </aside>
  );
}
