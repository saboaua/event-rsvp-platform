import type { Metadata } from "next";
import { NotificationList } from "@/components/notifications/notification-list";
import { requireUser } from "@/lib/auth";
import { getNotifications } from "@/lib/notifications";
import { markNotificationsRead } from "./actions";

export const metadata: Metadata = { title: "Notifications — Gather" };

export default async function NotificationsPage() {
  const { supabase, user } = await requireUser("/dashboard/notifications");
  const feed = await getNotifications(supabase, user.id, 100);
  const markAll = markNotificationsRead.bind(null, undefined);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-ink">Notifications</h1>
          <p className="mt-1.5 text-sm text-muted">
            {feed.unread ? `${feed.unread} unread` : "RSVPs and team updates for your events."}
          </p>
        </div>
        {feed.unread > 0 && (
          <form action={markAll}>
            <button type="submit" className="min-h-11 rounded-full px-3 text-sm font-semibold text-brand-600 hover:bg-blue-50">
              Mark all as read
            </button>
          </form>
        )}
      </div>
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
        <NotificationList items={feed.items} now={Date.now()} available={feed.available} />
      </div>
    </div>
  );
}
