"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { describeAdminError } from "@/lib/admin";

export type AdminActionState = { ok?: boolean; error?: string };

const uuid = z.string().uuid();
const reasonOf = (formData: FormData) => String(formData.get("reason") ?? "").trim().slice(0, 300);

function done(): AdminActionState {
  revalidatePath("/dashboard/admin", "layout");
  return { ok: true };
}

async function client() {
  if (!hasSupabaseEnv()) throw new Error("Supabase is not configured.");
  return createClient();
}

export async function setUserDisabled(userId: string, disabled: boolean, _prev: AdminActionState, formData: FormData): Promise<AdminActionState> {
  if (!uuid.safeParse(userId).success) return { error: "Unknown account." };
  const supabase = await client();
  const { error } = await supabase.rpc("admin_set_user_disabled", {
    p_user_id: userId,
    p_disabled: disabled,
    p_reason: reasonOf(formData) || null,
    p_hide_events: disabled && formData.get("hide_events") === "on",
  });
  if (error) return { error: describeAdminError(error.message) };
  return done();
}

export async function setEventHidden(eventId: string, hidden: boolean, _prev: AdminActionState, formData: FormData): Promise<AdminActionState> {
  if (!uuid.safeParse(eventId).success) return { error: "Unknown event." };
  const supabase = await client();
  const { error } = await supabase.rpc("admin_set_event_hidden", {
    p_event_id: eventId,
    p_hidden: hidden,
    p_reason: reasonOf(formData) || null,
  });
  if (error) return { error: describeAdminError(error.message) };
  return done();
}

export async function deleteEvent(eventId: string, title: string, _prev: AdminActionState, formData: FormData): Promise<AdminActionState> {
  if (!uuid.safeParse(eventId).success) return { error: "Unknown event." };
  if (String(formData.get("confirm") ?? "").trim() !== title.trim()) {
    return { error: "Type the event name exactly to confirm." };
  }
  const supabase = await client();

  // Pictures first: the cover and gallery live under "<eventId>/".
  const paths: string[] = [];
  for (const folder of [eventId, `${eventId}/gallery`]) {
    const { data } = await supabase.storage.from("event-covers").list(folder, { limit: 100 });
    for (const f of data ?? []) if (f.id) paths.push(`${folder}/${f.name}`);
  }
  if (paths.length) await supabase.storage.from("event-covers").remove(paths);

  const { error } = await supabase.rpc("admin_delete_event", { p_event_id: eventId, p_reason: reasonOf(formData) || null });
  if (error) return { error: describeAdminError(error.message) };
  return done();
}
