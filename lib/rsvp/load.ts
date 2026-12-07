import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { isLinkTokenShape } from "./tokens";
import type { RsvpRecord } from "./types";

/** The guest's RSVP for a private link, or null. One database call per request. */
export const loadRsvp = cache(async (token: string): Promise<RsvpRecord | null> => {
  if (!hasSupabaseEnv() || !isLinkTokenShape(token)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_rsvp", { p_link_token: token });
  if (error || !data) return null;
  return data as RsvpRecord;
});

export function rsvpIsOpen(event: RsvpRecord["event"]) {
  return event.status === "published" && new Date() <= new Date(event.rsvp_deadline ?? event.starts_at);
}
