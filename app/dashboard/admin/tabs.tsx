"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/dashboard/admin", label: "Overview" },
  { href: "/dashboard/admin/users", label: "Accounts" },
  { href: "/dashboard/admin/events", label: "Events" },
  { href: "/dashboard/admin/log", label: "Log" },
];

export function AdminTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="-mx-4 mt-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-1 rounded-full bg-white p-1 shadow-sm ring-1 ring-slate-200/70">
        {TABS.map((t) => {
          const active = t.href === "/dashboard/admin" ? pathname === t.href : pathname.startsWith(t.href);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-10 items-center rounded-full px-4 text-sm font-medium transition ${active ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
