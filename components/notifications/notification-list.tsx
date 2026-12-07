"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { BellOff, CalendarCheck, PartyPopper, UserPlus, UserRoundCheck } from "lucide-react";
import { markNotificationsRead } from "@/app/dashboard/notifications/actions";
import type { NotificationItem } from "@/lib/notifications";

const icons = {
  welcome: { Icon: PartyPopper, cls: "bg-violet-50 text-violet-600" },
  rsvp_new: { Icon: UserRoundCheck, cls: "bg-emerald-50 text-emerald-600" },
  rsvp_changed: { Icon: CalendarCheck, cls: "bg-amber-50 text-amber-700" },
  team_added: { Icon: UserPlus, cls: "bg-blue-50 text-brand-600" },
} as const;

/** "just now", "5m", "3h", "2d", then a date. `now` comes from the server to keep SSR and client in sync. */
function timeAgo(iso: string, now: number) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function isSafeLink(link: string | null): link is string {
  return !!link && link.startsWith("/") && !link.startsWith("//");
}

export function NotificationList({
  items,
  now,
  onNavigate,
  available = true,
}: {
  items: NotificationItem[];
  now: number;
  onNavigate?: () => void;
  available?: boolean;
}) {
  const router = useRouter();
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [, startTransition] = useTransition();

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center px-6 py-12 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-muted">
          <BellOff size={22} />
        </span>
        <p className="mt-4 text-sm font-semibold text-ink">{available ? "You're all caught up" : "Notifications aren't set up yet"}</p>
        <p className="mt-1 max-w-[16rem] text-xs leading-5 text-muted">
          {available
            ? "We'll let you know when guests RSVP or you're added to an event team."
            : "Run supabase/migrations/002_notifications.sql in the Supabase SQL Editor to turn them on."}
        </p>
      </div>
    );
  }

  function open(item: NotificationItem) {
    if (!item.read_at && !readIds.has(item.id)) {
      setReadIds((prev) => new Set(prev).add(item.id));
      startTransition(() => markNotificationsRead(item.id));
    }
    onNavigate?.();
    if (isSafeLink(item.link)) router.push(item.link);
  }

  return (
    <ul className="divide-y divide-slate-100">
      {items.map((item) => {
        const unread = !item.read_at && !readIds.has(item.id);
        const { Icon, cls } = icons[item.kind] ?? icons.welcome;
        return (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => open(item)}
              className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50 active:bg-slate-100 ${unread ? "bg-blue-50/40" : ""}`}
            >
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${cls}`}>
                <Icon size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block text-sm leading-5 text-ink ${unread ? "font-semibold" : "font-medium"}`}>{item.title}</span>
                {item.body && <span className="mt-0.5 block truncate text-xs text-muted">{item.body}</span>}
              </span>
              <span className="flex shrink-0 flex-col items-end gap-1.5 pt-0.5">
                <span className="text-[11px] text-muted">{timeAgo(item.created_at, now)}</span>
                {unread && <span className="h-2 w-2 rounded-full bg-brand-600" aria-label="Unread" />}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
