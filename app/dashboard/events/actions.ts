"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { describeDbError, requireUser } from "@/lib/auth";
import {
  makeSlug,
  readEventForm,
  validateEvent,
  type EventFormState,
  type EventStatus,
} from "@/lib/events/schema";

export async function createEvent(_prev: EventFormState, formData: FormData): Promise<EventFormState> {
  const { supabase, user } = await requireUser("/dashboard/events/new");
  const values = readEventForm(formData);
  const result = validateEvent(values);
  if (!result.ok) {
    return { error: "Please fix the highlighted fields.", fieldErrors: result.fieldErrors, values };
  }

  const status: EventStatus = formData.get("intent") === "publish" ? "published" : "draft";

  // Retry on the very unlikely chance that the random slug is already taken.
  let eventId: string | null = null;
  for (let attempt = 0; attempt < 3 && !eventId; attempt++) {
    const { data, error } = await supabase
      .from("events")
      .insert({ ...result.data, owner_id: user.id, slug: makeSlug(result.data.title), status })
      .select("id")
      .single();

    if (data) eventId = data.id;
    else if (error?.code !== "23505") return { error: describeDbError(error!), values };
  }

  if (!eventId) return { error: "Could not create a unique link for this event. Please try again.", values };

  revalidatePath("/dashboard");
  redirect(`/dashboard/events/${eventId}?created=1`);
}

export async function updateEvent(eventId: string, _prev: EventFormState, formData: FormData): Promise<EventFormState> {
  const { supabase } = await requireUser(`/dashboard/events/${eventId}/edit`);
  const values = readEventForm(formData);
  const result = validateEvent(values);
  if (!result.ok) {
    return { error: "Please fix the highlighted fields.", fieldErrors: result.fieldErrors, values };
  }

  // RLS only lets owners and admins update; an empty result means no permission.
  const { data, error } = await supabase.from("events").update(result.data).eq("id", eventId).select("id");
  if (error) return { error: describeDbError(error), values };
  if (!data?.length) return { error: "You don't have permission to edit this event.", values };

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/events/${eventId}`);
  redirect(`/dashboard/events/${eventId}?saved=1`);
}

export async function setEventStatus(eventId: string, status: EventStatus) {
  const { supabase } = await requireUser(`/dashboard/events/${eventId}`);
  const { data, error } = await supabase.from("events").update({ status }).eq("id", eventId).select("slug");
  if (error || !data?.length) {
    redirect(`/dashboard/events/${eventId}?error=status`);
  }

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/events/${eventId}`);
  revalidatePath(`/e/${data[0].slug}`);
  redirect(`/dashboard/events/${eventId}?status=${status}`);
}
