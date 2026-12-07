"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";

/** Mark one notification (or all of them, when no id is given) as read. */
export async function markNotificationsRead(id?: string) {
  const { supabase, user } = await requireUser();
  let query = supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", user.id).is("read_at", null);
  if (id) query = query.eq("id", id);
  await query;
  revalidatePath("/dashboard", "layout");
}
