import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { EventRow } from "./schema";

export function getTimeZones() {
  const zones = Intl.supportedValuesOf("timeZone");
  return zones.includes("UTC") ? zones : ["UTC", ...zones];
}

export type DashboardEvent = EventRow & { role: "owner" | "admin" | "checkin_staff" };

/**
 * Events this user owns or is on the team of.
 * (Published events are readable by everyone, so we can't just select all rows.)
 */
export async function listMyEvents(supabase: SupabaseClient, userId: string) {
  const { data: memberships, error: memberError } = await supabase
    .from("event_members")
    .select("event_id, role")
    .eq("user_id", userId);
  if (memberError) return { events: [] as DashboardEvent[], error: memberError };

  const roleById = new Map(memberships.map((m) => [m.event_id as string, m.role as DashboardEvent["role"]]));
  const ids = [...roleById.keys()];
  const filter = ids.length ? `owner_id.eq.${userId},id.in.(${ids.join(",")})` : `owner_id.eq.${userId}`;

  const { data, error } = await supabase
    .from("events")
    .select("*")
    .or(filter)
    .order("starts_at", { ascending: true });
  if (error) return { events: [] as DashboardEvent[], error };

  const events = (data as EventRow[]).map((e) => ({
    ...e,
    role: e.owner_id === userId ? "owner" : roleById.get(e.id) ?? "checkin_staff",
  })) as DashboardEvent[];
  return { events, error: null };
}

/** An event the user is on the team of, with their role; null if not found or no access. */
export async function getMyEvent(supabase: SupabaseClient, userId: string, eventId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(eventId)) return null;

  const { data: event } = await supabase.from("events").select("*").eq("id", eventId).maybeSingle();
  if (!event) return null;

  if (event.owner_id === userId) return { event: event as EventRow, role: "owner" as const };

  const { data: member } = await supabase
    .from("event_members")
    .select("role")
    .eq("event_id", eventId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!member) return null; // e.g. someone else's published event

  return { event: event as EventRow, role: member.role as DashboardEvent["role"] };
}

export async function getGuestCounts(supabase: SupabaseClient, eventId: string) {
  const { data: guests } = await supabase
    .from("guests")
    .select("status, guest_participants(count)")
    .eq("event_id", eventId);

  const counts = { accepted: 0, declined: 0, pending: 0, headcount: 0 };
  for (const g of (guests ?? []) as { status: keyof typeof counts; guest_participants: { count: number }[] }[]) {
    counts[g.status] += 1;
    if (g.status === "accepted") counts.headcount += 1 + (g.guest_participants?.[0]?.count ?? 0);
  }
  return counts;
}
