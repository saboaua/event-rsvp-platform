import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import { Logo, buttonClass } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { formatEventDate, formatShortDate, formatTimeRange } from "@/lib/events/datetime";
import { categoryLabel } from "@/lib/events/schema";
import { submitRsvp } from "./actions";
import { RsvpForm } from "./rsvp-form";

// Only fields that are safe to show the public. Never select owner or guest data here.
const PUBLIC_COLUMNS =
  "title, slug, category, description, starts_at, ends_at, timezone, venue_name, venue_address, rsvp_deadline, allow_plus_ones, max_plus_ones, status";

type PublicEvent = {
  title: string;
  slug: string;
  category: string | null;
  description: string | null;
  starts_at: string;
  ends_at: string | null;
  timezone: string;
  venue_name: string | null;
  venue_address: string | null;
  rsvp_deadline: string | null;
  allow_plus_ones: boolean;
  max_plus_ones: number;
  require_ticket: boolean;
};

const getPublishedEvent = cache(async (slug: string) => {
  if (!hasSupabaseEnv() || !/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("events")
    .select(PUBLIC_COLUMNS)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (!data) return null;

  // These come from migration 003; until it has been run the page shows "RSVP opening soon".
  const [ticket, spots] = await Promise.all([
    supabase.from("events").select("require_ticket").eq("slug", slug).maybeSingle(),
    supabase.rpc("event_spots_left", { p_slug: slug }),
  ]);
  const rsvpReady = !ticket.error && !spots.error;
  return {
    event: { ...(data as Omit<PublicEvent, "require_ticket">), require_ticket: Boolean(ticket.data?.require_ticket) } as PublicEvent,
    spotsLeft: (spots.data as number | null) ?? null,
    rsvpReady,
  };
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const found = await getPublishedEvent(slug);
  if (!found) return { title: "Event not found — Gather" };
  const { event } = found;
  return {
    title: `${event.title} — RSVP`,
    description: `${formatEventDate(event.starts_at, event.timezone)}${event.venue_name ? ` · ${event.venue_name}` : ""}`,
  };
}

export default async function PublicEventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = await getPublishedEvent(slug);
  if (!found) notFound();
  const { event, spotsLeft, rsvpReady } = found;

  const deadlinePassed = event.rsvp_deadline ? new Date(event.rsvp_deadline) < new Date() : false;
  const eventPassed = new Date(event.ends_at ?? event.starts_at) < new Date();
  const mapsUrl = event.venue_address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([event.venue_name, event.venue_address].filter(Boolean).join(", "))}`
    : null;

  return (
    <main className="min-h-dvh bg-canvas pb-[var(--safe-bottom)]">
      <header className="mx-auto max-w-3xl px-6 pb-6 pt-[calc(1.5rem+var(--safe-top))]">
        <Logo />
      </header>
      <div className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
        <article className="overflow-hidden rounded-[1.75rem] border border-white bg-white shadow-soft">
          <div className="bg-gradient-to-br from-brand-600 to-indigo-600 px-7 py-10 text-white sm:px-10 sm:py-14">
            {categoryLabel(event.category) && (
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-100">{categoryLabel(event.category)}</p>
            )}
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">{event.title}</h1>
            {rsvpReady && !eventPassed && !deadlinePassed && (
              <a href="#rsvp" className={buttonClass("light", "md", "mt-6")}>
                RSVP now
              </a>
            )}
          </div>

          <div className="space-y-5 px-7 py-8 sm:px-10">
            <div className="flex gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-brand-600">
                <CalendarDays size={20} />
              </span>
              <div>
                <p className="font-semibold text-ink">{formatEventDate(event.starts_at, event.timezone)}</p>
                <p className="text-sm text-muted">
                  {formatTimeRange(event.starts_at, event.ends_at, event.timezone)}
                </p>
              </div>
            </div>

            {(event.venue_name || event.venue_address) && (
              <div className="flex gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-brand-600">
                  <MapPin size={20} />
                </span>
                <div>
                  {event.venue_name && <p className="font-semibold text-ink">{event.venue_name}</p>}
                  {event.venue_address && <p className="text-sm text-muted">{event.venue_address}</p>}
                  {mapsUrl && (
                    <a href={mapsUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-sm font-semibold text-brand-600 hover:text-brand-700">
                      Open in Maps →
                    </a>
                  )}
                </div>
              </div>
            )}

            {event.rsvp_deadline && (
              <div className="flex gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-brand-600">
                  <Clock size={20} />
                </span>
                <div>
                  <p className="font-semibold text-ink">Please respond by</p>
                  <p className="text-sm text-muted">{formatShortDate(event.rsvp_deadline, event.timezone)}</p>
                </div>
              </div>
            )}

            {event.description && (
              <p className="whitespace-pre-line border-t border-slate-100 pt-6 leading-7 text-ink">{event.description}</p>
            )}

            {eventPassed ? (
              <p className="rounded-2xl bg-canvas p-5 text-center text-sm font-medium text-muted">This event has already taken place.</p>
            ) : deadlinePassed ? (
              <p className="rounded-2xl bg-canvas p-5 text-center text-sm font-medium text-muted">RSVPs for this event are closed.</p>
            ) : !rsvpReady ? (
              <div className="rounded-2xl bg-canvas p-5 text-center">
                <p className="font-semibold text-ink">RSVP opening soon</p>
                <p className="mt-1 text-sm text-muted">The host will be collecting responses here. Check back shortly.</p>
              </div>
            ) : (
              <div id="rsvp" className="scroll-mt-6 border-t border-slate-100 pt-7">
                <RsvpForm
                  action={submitRsvp.bind(null, event.slug)}
                  allowPlusOnes={event.allow_plus_ones}
                  maxPlusOnes={event.max_plus_ones}
                  spotsLeft={spotsLeft}
                  requireTicket={event.require_ticket}
                />
              </div>
            )}
          </div>
        </article>
      </div>
    </main>
  );
}
