import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isMissingSchema } from "@/lib/auth";

export type NotificationItem = {
  id: string;
  kind: "welcome" | "rsvp_new" | "rsvp_changed" | "team_added";
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
};

export type NotificationFeed = {
  items: NotificationItem[];
  unread: number;
  /** False until supabase/migrations/002_notifications.sql has been run. */
  available: boolean;
};

export async function getNotifications(supabase: SupabaseClient, userId: string, limit = 20): Promise<NotificationFeed> {
  const [list, count] = await Promise.all([
    supabase
      .from("notifications")
      .select("id, kind, title, body, link, read_at, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("read_at", null),
  ]);

  if (list.error) {
    // Bell stays usable (empty) if the migration hasn't been run yet.
    return { items: [], unread: 0, available: !isMissingSchema(list.error) };
  }
  return { items: list.data as NotificationItem[], unread: count.count ?? 0, available: true };
}
