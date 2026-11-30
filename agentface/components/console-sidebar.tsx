"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconAgent, IconApproval, IconAudit, IconBook, IconKey, IconOverview, IconPolicy, IconRequests, IconSettings, IconUsers } from "@/components/icons";

const groups = [
  {
    label: "Monitor",
    items: [
      { href: "/overview", label: "Overview", icon: IconOverview },
      { href: "/requests", label: "Requests", icon: IconRequests },
      { href: "/approvals", label: "Approvals", icon: IconApproval },
      { href: "/audit", label: "Audit log", icon: IconAudit },
    ],
  },
  {
    label: "Configure",
    items: [
      { href: "/agents", label: "Agents", icon: IconAgent },
      { href: "/policies", label: "Policies", icon: IconPolicy },
      { href: "/api-access", label: "API keys", icon: IconKey },
    ],
  },
  {
    label: "Workspace",
    items: [
      { href: "/users", label: "Users", icon: IconUsers, adminOnly: true },
      { href: "/settings", label: "Settings", icon: IconSettings },
    ],
  },
  {
    label: "Resources",
    items: [{ href: "/guide", label: "Documentation", icon: IconBook }],
  },
];

export function ConsoleNav({ isAdmin = false }: { isAdmin?: boolean }) {
  const pathname = usePathname();
  return (
    <nav className="sidebar-nav" aria-label="Console">
      {groups.map((group) => (
        <div className="nav-group" key={group.label}>
          <div className="nav-label">{group.label}</div>
          {group.items.filter((item) => isAdmin || !("adminOnly" in item && item.adminOnly)).map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="nav-link" aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined}>
              <Icon />
              {label}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}
