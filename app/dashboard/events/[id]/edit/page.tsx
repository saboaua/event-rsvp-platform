import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { updateEvent } from "../../actions";
import { EventForm } from "../../event-form";
import { requireUser } from "@/lib/auth";
import { utcToZonedLocal } from "@/lib/events/datetime";
import { getMyEvent, getTimeZones } from "@/lib/events/queries";
import type { EventFormValues } from "@/lib/events/schema";
import { coverUrl } from "@/lib/events/design";
import { getSiteUrl } from "@/lib/site-url";

export const metadata: Metadata = { title: "Edit event — Gather" };

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await requireUser(`/dashboard/events/${id}/edit`);
  const result = await getMyEvent(supabase, user.id, id);
  if (!result || (result.role !== "owner" && result.role !== "admin")) notFound();

  const e = result.event;
  const initial: EventFormValues = {
    title: e.title,
    category: e.category ?? "",
    description: e.description ?? "",
    starts_at: utcToZonedLocal(e.starts_at, e.timezone),
    ends_at: utcToZonedLocal(e.ends_at, e.timezone),
    timezone: e.timezone,
    venue_name: e.venue_name ?? "",
    venue_address: e.venue_address ?? "",
    rsvp_deadline: utcToZonedLocal(e.rsvp_deadline, e.timezone),
    capacity: e.capacity ? String(e.capacity) : "",
    allow_plus_ones: e.allow_plus_ones,
    max_plus_ones: String(e.max_plus_ones || 1),
    allow_guest_edits: e.allow_guest_edits,
    require_ticket: e.require_ticket ?? false,
    slug: e.slug,
    cover_layout: e.cover_layout ?? "overlay",
    theme_color: e.theme_color ?? "",
    title_font: e.title_font ?? "modern",
    preview_show_location: e.preview_show_location ?? true,
    dress_code: e.dress_code ?? "",
    schedule_json: JSON.stringify(e.schedule ?? []),
    links_json: JSON.stringify(e.links ?? []),
    questions_json: JSON.stringify(e.rsvp_questions ?? []),
    show_guest_list: e.show_guest_list ?? false,
  };
  const gallery = (e.gallery ?? []).map((g) => ({ ...g, url: coverUrl(g.path) ?? "" })).filter((g) => g.url);
  const { count: replies } = await supabase.from("guests").select("id", { count: "exact", head: true }).eq("event_id", e.id);
  const coverSrc = coverUrl(e.cover_image_path);
  const initialCover = coverSrc ? { url: coverSrc, width: e.cover_width ?? 1200, height: e.cover_height ?? 800 } : null;
  const siteHost = new URL(await getSiteUrl()).host;

  return (
    <div className="mx-auto max-w-4xl">
      <Link href={`/dashboard/events/${e.id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft size={16} /> Back to event
      </Link>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink">Edit event</h1>
      <div className="mt-6 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:mt-8 sm:p-8 sm:pb-0">
        <EventForm
          mode="edit"
          action={updateEvent.bind(null, e.id)}
          initial={initial}
          timeZones={getTimeZones()}
          cancelHref={`/dashboard/events/${e.id}`}
          initialCover={initialCover}
          initialPreviewUrl={coverUrl(e.og_image_path)}
          initialGallery={gallery}
          hasReplies={(replies ?? 0) > 0}
          siteHost={siteHost}
        />
      </div>
    </div>
  );
}
