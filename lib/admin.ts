import type { SupabaseClient } from "@supabase/supabase-js";
import { isMissingSchema } from "@/lib/auth";

export type AdminStats = {
  users: number;
  users_7d: number;
  users_30d: number;
  disabled_users: number;
  events: number;
  events_published: number;
  events_upcoming: number;
  events_hidden: number;
  events_7d: number;
  rsvps: number;
  rsvps_7d: number;
  people_coming: number;
  recent_users: { id: string; email: string; full_name: string | null; created_at: string }[];
  recent_events: { id: string; title: string; slug: string; status: string; created_at: string; hidden_at: string | null; owner_email: string | null }[];
};

export type AdminUser = {
  id: string;
  email: string;
  full_name: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  email_confirmed_at: string | null;
  disabled_at: string | null;
  disabled_reason: string | null;
  is_admin: boolean;
  events_count: number;
};

export type AdminEvent = {
  id: string;
  title: string;
  slug: string;
  status: "draft" | "published" | "archived";
  starts_at: string;
  created_at: string;
  venue_name: string | null;
  hidden_at: string | null;
  hidden_reason: string | null;
  owner_id: string;
  owner_email: string | null;
  owner_name: string | null;
  owner_disabled_at: string | null;
  rsvps: number;
  coming: number;
};

export type AdminLogRow = {
  id: number;
  action: "disable_user" | "enable_user" | "hide_event" | "unhide_event" | "delete_event";
  target_type: "user" | "event";
  target_id: string | null;
  target_label: string | null;
  reason: string | null;
  created_at: string;
  admin_email: string | null;
};

export type Page<T> = { total: number; rows: T[] };

export const PAGE_SIZE = 25;
export const EVENT_FILTERS = ["all", "upcoming", "published", "draft", "hidden"] as const;
export type EventFilter = (typeof EVENT_FILTERS)[number];

/** True for site admins. False before migration 007 is run. */
export async function isSiteAdmin(supabase: SupabaseClient) {
  const { data, error } = await supabase.rpc("is_site_admin");
  if (error) return false;
  return data === true;
}

/** Calls an admin RPC; `missing` is true when migration 007 hasn't been run. */
export async function adminRpc<T>(supabase: SupabaseClient, fn: string, args?: Record<string, unknown>) {
  const { data, error } = await supabase.rpc(fn, args);
  return { data: (data ?? null) as T | null, error, missing: isMissingSchema(error) };
}

export function describeAdminError(message: string) {
  if (message.includes("NOT_ADMIN")) return "Only Gather admins can do that.";
  if (message.includes("CANNOT_CHANGE_SELF")) return "You can't disable your own account.";
  if (message.includes("TARGET_IS_ADMIN")) return "This person is an admin. Remove them from site_admins in Supabase first.";
  if (message.includes("NOT_FOUND")) return "It doesn't exist anymore. Refresh the page.";
  return `Something went wrong: ${message}`;
}

export const ACTION_LABELS: Record<AdminLogRow["action"], string> = {
  disable_user: "Disabled account",
  enable_user: "Enabled account",
  hide_event: "Hid event",
  unhide_event: "Un-hid event",
  delete_event: "Deleted event",
};

export function pageParam(value: string | undefined) {
  const n = Number.parseInt(value ?? "1", 10);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 1000) : 1;
}
