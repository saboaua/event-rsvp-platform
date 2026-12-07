"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { Bell } from "lucide-react";
import { markNotificationsRead } from "@/app/dashboard/notifications/actions";
import type { NotificationFeed } from "@/lib/notifications";
import { NotificationList } from "./notification-list";

export function NotificationBell({ feed, now }: { feed: NotificationFeed; now: number }) {
  const [open, setOpen] = useState(false);
  const [clearedAll, setClearedAll] = useState(false);
  const [, startTransition] = useTransition();
  const rootRef = useRef<HTMLDivElement>(null);
  const unread = clearedAll ? 0 : feed.unread;

  // New data from the server (e.g. after a refresh) resets the optimistic "all read" state.
  useEffect(() => setClearedAll(false), [feed]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function markAll() {
    setClearedAll(true);
    startTransition(() => markNotificationsRead());
  }

  const items = clearedAll ? feed.items.map((i) => ({ ...i, read_at: i.read_at ?? new Date(now).toISOString() })) : feed.items;

  return (
    <div ref={rootRef} className="sm:relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="relative flex h-11 w-11 items-center justify-center rounded-full text-ink transition hover:bg-slate-100 active:scale-95"
      >
        <Bell size={21} />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          {/* Dim the page behind the sheet on phones. */}
          <div className="animate-fade-in fixed inset-0 top-[calc(4rem+var(--safe-top))] z-30 bg-slate-900/20 sm:hidden" aria-hidden />
          <div
            role="dialog"
            aria-label="Notifications"
            className="animate-pop-in fixed inset-x-0 top-[calc(4rem+var(--safe-top))] z-40 flex max-h-[calc(100dvh-4rem-var(--safe-top))] flex-col overflow-hidden rounded-b-3xl bg-white shadow-soft sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:max-h-[32rem] sm:w-96 sm:rounded-2xl sm:border sm:border-slate-100"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <h2 className="font-semibold text-ink">Notifications</h2>
              {unread > 0 && (
                <button type="button" onClick={markAll} className="rounded-full px-2.5 py-1.5 text-xs font-semibold text-brand-600 hover:bg-blue-50">
                  Mark all as read
                </button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain">
              <NotificationList items={items} now={now} available={feed.available} onNavigate={() => setOpen(false)} />
            </div>
            <Link
              href="/dashboard/notifications"
              onClick={() => setOpen(false)}
              className="border-t border-slate-100 px-4 py-3.5 text-center text-sm font-semibold text-brand-600 hover:bg-slate-50"
            >
              See all notifications
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
