"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { describeDbError, requireUser } from "@/lib/auth";
import { applyCoverFromForm } from "@/lib/events/cover";
import type { GalleryPhoto } from "@/lib/events/details";
import { applyGalleryFromForm } from "@/lib/events/gallery";
import {
  makeSlug,
  readEventForm,
  validateEvent,
  type EventFormState,
  type EventStatus,
} from "@/lib/events/schema";

const SLUG_TAKEN = "That link name is already taken. Try another one.";

function isSlugConflict(error: { code?: string; message: string } | null) {
  return !!error && (error.message.includes("SLUG_TAKEN") || (error.code === "23505" && /slug/i.test(error.message)));
}

async function slugAvailable(supabase: Awaited<ReturnType<typeof requireUser>>["supabase"], slug: string, eventId?: string) {
  const { data, error } = await supabase.rpc("event_slug_available", { p_slug: slug, p_event_id: eventId ?? null });
  return error ? true : data !== false; // before migration 004 the insert/update itself still catches duplicates
}

export async function createEvent(_prev: EventFormState, formData: FormData): Promise<EventFormState> {
  const { supabase, user } = await requireUser("/dashboard/events/new");
  const values = readEventForm(formData);
  const result = validateEvent(values);
  if (!result.ok) {
    return { error: "Please fix the highlighted fields.", fieldErrors: result.fieldErrors, values };
  }

  const { slug: customSlug, ...fields } = result.data;
  const status: EventStatus = formData.get("intent") === "publish" ? "published" : "draft";
  if (customSlug && !(await slugAvailable(supabase, customSlug))) {
    return { error: "Please fix the highlighted fields.", fieldErrors: { slug: SLUG_TAKEN }, values };
  }

  // A made-up link name gets a random ending; retry on the very unlikely chance it's taken.
  let eventId: string | null = null;
  for (let attempt = 0; attempt < 3 && !eventId; attempt++) {
    const { data, error } = await supabase
      .from("events")
      .insert({ ...fields, owner_id: user.id, slug: customSlug ?? makeSlug(fields.title), status })
      .select("id")
      .single();

    if (data) eventId = data.id;
    else if (isSlugConflict(error)) {
      if (customSlug) return { error: "Please fix the highlighted fields.", fieldErrors: { slug: SLUG_TAKEN }, values };
    } else return { error: describeDbError(error!), values };
  }
  if (!eventId) return { error: "Could not create a unique link for this event. Please try again.", values };

  // Both always run; either can report a problem.
  const coverError = await applyCoverFromForm(supabase, eventId, formData, null);
  const galleryError = await applyGalleryFromForm(supabase, eventId, formData, []);
  const pictureError = coverError ?? galleryError;

  revalidatePath("/dashboard");
  redirect(`/dashboard/events/${eventId}?created=1${pictureError ? "&picture=failed" : ""}`);
}

export async function updateEvent(eventId: string, _prev: EventFormState, formData: FormData): Promise<EventFormState> {
  const { supabase } = await requireUser(`/dashboard/events/${eventId}/edit`);
  const values = readEventForm(formData);
  const result = validateEvent(values);
  if (!result.ok) {
    return { error: "Please fix the highlighted fields.", fieldErrors: result.fieldErrors, values };
  }

  const { data: before } = await supabase
    .from("events")
    .select("slug, cover_image_path, og_image_path, gallery")
    .eq("id", eventId)
    .maybeSingle();
  if (!before) return { error: "You don't have permission to edit this event.", values };

  const { slug: customSlug, ...fields } = result.data;
  const newSlug = customSlug && customSlug !== before.slug ? customSlug : null;
  if (newSlug && !(await slugAvailable(supabase, newSlug, eventId))) {
    return { error: "Please fix the highlighted fields.", fieldErrors: { slug: SLUG_TAKEN }, values };
  }

  // RLS only lets owners and admins update; an empty result means no permission.
  const { data, error } = await supabase
    .from("events")
    .update(newSlug ? { ...fields, slug: newSlug } : fields)
    .eq("id", eventId)
    .select("id");
  if (isSlugConflict(error)) return { error: "Please fix the highlighted fields.", fieldErrors: { slug: SLUG_TAKEN }, values };
  if (error) return { error: describeDbError(error), values };
  if (!data?.length) return { error: "You don't have permission to edit this event.", values };

  // Both always run; either can report a problem.
  const coverError = await applyCoverFromForm(supabase, eventId, formData, before);
  const galleryError = await applyGalleryFromForm(supabase, eventId, formData, (before.gallery ?? []) as GalleryPhoto[]);
  const pictureError = coverError ?? galleryError;

  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/events/${eventId}`);
  revalidatePath(`/e/${before.slug}`);
  if (newSlug) revalidatePath(`/e/${newSlug}`);
  redirect(`/dashboard/events/${eventId}?saved=1${pictureError ? "&picture=failed" : ""}`);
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
