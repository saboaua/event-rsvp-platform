"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isMissingSchema, requireUser } from "@/lib/auth";
import { ASSIGNABLE_ROLES, describeTeamError } from "@/lib/team";

export type AddMemberState = { error?: string; message?: string; values?: { email?: string; role?: string } };

const addSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter their email address."),
  role: z.enum(ASSIGNABLE_ROLES, { error: "Choose a role." }),
});

export async function addMember(eventId: string, _prev: AddMemberState, formData: FormData): Promise<AddMemberState> {
  const { supabase } = await requireUser(`/dashboard/events/${eventId}/team`);
  const values = { email: String(formData.get("email") ?? ""), role: String(formData.get("role") ?? "") };
  const parsed = addSchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, values };

  const { data, error } = await supabase.rpc("add_event_member", {
    p_event_id: eventId,
    p_email: parsed.data.email,
    p_role: parsed.data.role,
  });
  if (error) {
    if (isMissingSchema(error) || error.code === "PGRST202") {
      return { error: "Team management isn't set up yet. Run supabase/migrations/005_team.sql in Supabase, then try again.", values };
    }
    return { error: describeTeamError(error.message), values };
  }

  revalidatePath(`/dashboard/events/${eventId}/team`);
  const name = (data as { name?: string } | null)?.name ?? parsed.data.email;
  const role = parsed.data.role === "admin" ? "an admin" : "check-in staff";
  // Clear the form, and go back to the role with the fewest rights so nobody becomes admin by accident.
  return { message: `${name} was added as ${role}. They'll see this event on their dashboard.`, values: { email: "", role: "checkin_staff" } };
}

export async function changeRole(eventId: string, userId: string, formData: FormData) {
  const { supabase } = await requireUser(`/dashboard/events/${eventId}/team`);
  const role = String(formData.get("role") ?? "");
  if (!(ASSIGNABLE_ROLES as readonly string[]).includes(role)) return;
  // RLS: only the owner can change roles.
  await supabase.from("event_members").update({ role }).eq("event_id", eventId).eq("user_id", userId);
  revalidatePath(`/dashboard/events/${eventId}/team`);
}

export async function removeMember(eventId: string, userId: string) {
  const { supabase } = await requireUser(`/dashboard/events/${eventId}/team`);
  // RLS: only the owner can remove others.
  await supabase.from("event_members").delete().eq("event_id", eventId).eq("user_id", userId);
  revalidatePath(`/dashboard/events/${eventId}/team`);
}

export async function leaveEvent(eventId: string) {
  const { supabase, user } = await requireUser(`/dashboard/events/${eventId}/team`);
  await supabase.from("event_members").delete().eq("event_id", eventId).eq("user_id", user.id);
  revalidatePath("/dashboard");
  redirect("/dashboard?left=1");
}
