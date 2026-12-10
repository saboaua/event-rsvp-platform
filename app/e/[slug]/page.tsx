import type { Metadata } from "next";
import { cache } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { CalendarDays, Clock, Gift, Globe, Link as LinkIcon, MapPin, Music, Shirt } from "lucide-react";
import { Logo, buttonClass } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { formatEventDate, formatShortDate, formatTimeRange } from "@/lib/events/datetime";
import { categoryLabel } from "@/lib/events/schema";
import { accentTint, coverUrl, isFont, isLayout, readableAccent, type CoverLayout, type TitleFont } from "@/lib/events/design";
import { titleFontClass } from "@/lib/fonts";
import { getSiteUrl } from "@/lib/site-url";
import { InviteHero } from "@/components/invite/invite-hero";
import { GalleryViewer } from "@/components/invite/gallery-viewer";
import { linkLabel, type EventLink, type GalleryPhoto, type RsvpQuestion, type ScheduleItem } from "@/lib/events/details";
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

type Design = {
  cover_image_path: string | null;
  og_image_path: string | null;
  cover_width: number | null;
  cover_height: number | null;
  cover_layout: CoverLayout;
  theme_color: string | null;
  title_font: TitleFont;
  preview_show_location: boolean;
};

const DEFAULT_DESIGN: Design = {
  cover_image_path: null,
  og_image_path: null,
  cover_width: null,
  cover_height: null,
  cover_layout: "overlay",
  theme_color: null,
  title_font: "modern",
  preview_show_location: true,
};
type Details = {
  dress_code: string | null;
  schedule: ScheduleItem[];
  links: EventLink[];
  gallery: GalleryPhoto[];
  rsvp_questions: RsvpQuestion[];
};
const NO_DETAILS: Details = { dress_code: null, schedule: [], links: [], gallery: [], rsvp_questions: [] };
const DETAIL_COLUMNS = "dress_code, schedule, links, gallery, rsvp_questions";

const DESIGN_COLUMNS = "cover_image_path, og_image_path, cover_width, cover_height, cover_layout, theme_color, title_font, preview_show_location";

const getPublishedEvent = cache(async (slug: string) => {
  if (!hasSupabaseEnv() || !/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("events")
    .select(PUBLIC_COLUMNS)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (!data) {
    // An old link name (changed in the editor) still leads to the event.
    const { data: current } = await supabase.rpc("resolve_event_slug", { p_slug: slug });
    return typeof current === "string" && current !== slug ? { redirectTo: current } : null;
  }

  // require_ticket and the RSVP functions come from migration 003, the design from 004;
  // until those have been run the page still works with defaults.
  // Phase 2 details (dress code, program, links, gallery, questions) come from migration 006.
  const [ticket, spots, design, more, attendees] = await Promise.all([
    supabase.from("events").select("require_ticket").eq("slug", slug).maybeSingle(),
    supabase.rpc("event_spots_left", { p_slug: slug }),
    supabase.from("events").select(DESIGN_COLUMNS).eq("slug", slug).maybeSingle(),
    supabase.from("events").select(DETAIL_COLUMNS).eq("slug", slug).maybeSingle(),
    supabase.rpc("event_public_attendees", { p_slug: slug }),
  ]);
  const extra = (more.error || !more.data ? NO_DETAILS : { ...NO_DETAILS, ...(more.data as Partial<Details>) }) as Details;
  const d = (design.error ? DEFAULT_DESIGN : { ...DEFAULT_DESIGN, ...(design.data as Partial<Design>) }) as Design;
  return {
    event: { ...(data as Omit<PublicEvent, "require_ticket">), require_ticket: Boolean(ticket.data?.require_ticket) } as PublicEvent,
    design: { ...d, cover_layout: isLayout(d.cover_layout) ? d.cover_layout : "overlay", title_font: isFont(d.title_font) ? d.title_font : "modern" } as Design,
    spotsLeft: (spots.data as number | null) ?? null,
    rsvpReady: !ticket.error && !spots.error,
    details: extra,
    attendees: (attendees.error ? null : (attendees.data as { count: number; names: string[] } | null)) ?? null,
  };
});

function previewDescription(event: PublicEvent, design: Design) {
  const when = `${formatEventDate(event.starts_at, event.timezone)} · ${formatTimeRange(event.starts_at, event.ends_at, event.timezone)}`;
  return design.preview_show_location && event.venue_name ? `${when} · ${event.venue_name}` : when;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const found = await getPublishedEvent(slug);
  if (!found || "redirectTo" in found) return { title: "Event not found — Gather" };
  const { event, design } = found;
  const siteUrl = await getSiteUrl();
  const pageUrl = `${siteUrl}/e/${event.slug}`;
  const description = previewDescription(event, design);
  // The picture made for link previews (1200×630), or a generated card with the title and date.
  const image = coverUrl(design.og_image_path) ?? `${siteUrl}/e/${event.slug}/og`;

  return {
    title: `${event.title} — You're invited`,
    description,
    // Invitations are for the people they're sent to, not for search engines.
    robots: { index: false, follow: false },
    alternates: { canonical: pageUrl },
    openGraph: {
      type: "website",
      siteName: "Gather",
      url: pageUrl,
      title: event.title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: event.title }],
    },
    twitter: { card: "summary_large_image", title: event.title, description, images: [image] },
    other: { "theme-color": readableAccent(design.theme_color) },
  };
}

function eventPassedCheck(event: PublicEvent) {
  return new Date(event.ends_at ?? event.starts_at) < new Date();
}

export default async function PublicEventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = await getPublishedEvent(slug);
  if (!found) notFound();
  if ("redirectTo" in found) permanentRedirect(`/e/${found.redirectTo}`);
  const { event, design, spotsLeft, rsvpReady, details, attendees } = found;
  const photos = details.gallery.map((g) => ({ url: coverUrl(g.path) ?? "", w: g.w, h: g.h })).filter((g) => g.url);
  const accent = readableAccent(design.theme_color);
  const cover = coverUrl(design.cover_image_path);
  const showRsvpButton = rsvpReady && !eventPassedCheck(event) && !(event.rsvp_deadline && new Date(event.rsvp_deadline) < new Date());

  const deadlinePassed = event.rsvp_deadline ? new Date(event.rsvp_deadline) < new Date() : false;
  const eventPassed = new Date(event.ends_at ?? event.starts_at) < new Date();
  const mapsUrl = event.venue_address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([event.venue_name, event.venue_address].filter(Boolean).join(", "))}`
    : null;

  return (
    <main
      data-accent
      className="min-h-dvh pb-[var(--safe-bottom)]"
      style={{ ["--accent" as string]: accent, ["--accent-tint" as string]: accentTint(accent, 0.1), background: `linear-gradient(180deg, ${accentTint(accent, 0.08)} 0%, #f7f8fa 420px)` }}
    >
      <header className="mx-auto max-w-3xl px-6 pb-6 pt-[calc(1.5rem+var(--safe-top))]">
        <Logo />
      </header>
      <div className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
        <article className="overflow-hidden rounded-[1.75rem] border border-white bg-white shadow-soft">
          <InviteHero
            title={event.title}
            eyebrow={categoryLabel(event.category)}
            coverUrl={cover}
            coverWidth={design.cover_width}
            coverHeight={design.cover_height}
            layout={design.cover_layout}
            accent={accent}
            fontClass={titleFontClass(design.title_font)}
          >
            {showRsvpButton && (
              <a
                href="#rsvp"
                className={buttonClass(cover && design.cover_layout !== "overlay" ? "primary" : "light", "md", "mt-6")}
              >
                RSVP now
              </a>
            )}
          </InviteHero>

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

            {details.dress_code && (
              <div className="flex gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-brand-600">
                  <Shirt size={20} />
                </span>
                <div>
                  <p className="font-semibold text-ink">Dress code</p>
                  <p className="text-sm text-muted">{details.dress_code}</p>
                </div>
              </div>
            )}

            {event.description && (
              <p className="whitespace-pre-line border-t border-slate-100 pt-6 leading-7 text-ink">{event.description}</p>
            )}

            {details.schedule.length > 0 && (
              <section aria-labelledby="program-title" className="border-t border-slate-100 pt-6">
                <h2 id="program-title" className="font-semibold text-ink">Program</h2>
                <ol className="mt-4 space-y-0">
                  {details.schedule.map((item, i) => (
                    <li key={i} className="relative flex gap-4 pb-5 last:pb-0">
                      {i < details.schedule.length - 1 && <span className="absolute left-[5px] top-4 h-full w-px bg-slate-200" aria-hidden />}
                      <span className="relative mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full border-2 border-white bg-brand-600 ring-1 ring-slate-200" aria-hidden />
                      <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
                        {item.time && <span className="w-20 shrink-0 text-sm font-semibold tabular-nums text-brand-600">{item.time}</span>}
                        <span className="text-ink">{item.title}</span>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {photos.length > 0 && (
              <section aria-label="Photos" className="border-t border-slate-100 pt-6">
                <GalleryViewer photos={photos} title={event.title} />
              </section>
            )}

            {details.links.length > 0 && (
              <div className="flex flex-wrap gap-2.5 border-t border-slate-100 pt-6">
                {details.links.map((l, i) => {
                  const Icon = l.kind === "registry" ? Gift : l.kind === "music" ? Music : l.kind === "website" ? Globe : LinkIcon;
                  return (
                    <a key={i} href={l.url} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary")}>
                      <Icon size={16} className="text-brand-600" /> {linkLabel(l)}
                    </a>
                  );
                })}
              </div>
            )}

            {attendees && attendees.count > 0 && (
              <section aria-labelledby="coming-title" className="border-t border-slate-100 pt-6">
                <h2 id="coming-title" className="font-semibold text-ink">
                  {attendees.count} {attendees.count === 1 ? "person is" : "people are"} coming
                </h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {attendees.names.slice(0, 24).map((n, i) => (
                    <li key={i} className="flex items-center gap-2 rounded-full bg-canvas py-1 pl-1 pr-3 text-sm text-ink">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-50 text-xs font-semibold text-brand-600" aria-hidden>
                        {n.slice(0, 1).toUpperCase()}
                      </span>
                      {n}
                    </li>
                  ))}
                  {attendees.count > 24 && <li className="self-center text-sm text-muted">and {attendees.count - 24} more</li>}
                </ul>
              </section>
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
                  questions={details.rsvp_questions}
                />
              </div>
            )}
          </div>
        </article>
      </div>
    </main>
  );
}
