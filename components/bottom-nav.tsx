"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, CalendarDays, Plus } from "lucide-react";

/** Phone-only tab bar, like a native app. Hidden on full-screen form pages so it never covers Save. */
export function BottomNav({ unread }: { unread: number }) {
  const pathname = usePathname();
  if (pathname.endsWith("/new") || pathname.endsWith("/edit")) return null;

  const tabs = [
    { href: "/dashboard", label: "Events", Icon: CalendarDays, active: pathname === "/dashboard" || /^\/dashboard\/events\/[^/]+$/.test(pathname) },
    { href: "/dashboard/events/new", label: "New event", Icon: Plus, primary: true },
    { href: "/dashboard/notifications", label: "Alerts", Icon: Bell, active: pathname === "/dashboard/notifications", badge: unread },
  ];

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 pb-[var(--safe-bottom)] backdrop-blur sm:hidden print:hidden"
    >
      <ul className="grid h-16 grid-cols-3">
        {tabs.map(({ href, label, Icon, active, primary, badge }) => (
          <li key={href} className="flex">
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition active:scale-95 ${
                active ? "text-brand-600" : "text-muted"
              }`}
            >
              {primary ? (
                <span className="flex h-9 w-12 items-center justify-center rounded-full bg-brand-600 text-white shadow-sm">
                  <Icon size={20} />
                </span>
              ) : (
                <span className="relative flex h-9 items-center">
                  <Icon size={22} strokeWidth={active ? 2.4 : 2} />
                  {!!badge && (
                    <span className="absolute -right-2 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                      {badge > 99 ? "99+" : badge}
                    </span>
                  )}
                </span>
              )}
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
