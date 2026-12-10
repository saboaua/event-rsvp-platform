import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { Archive, ArrowLeft, CalendarDays, ChevronRight, Clock, ExternalLink, UserCog, MapPin, Pencil, RotateCcw, Send, Users } from "lucide-react";
import { setEventStatus } from "../actions";
import { Alert, buttonClass } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { CopyButton } from "@/components/copy-button";
import { QrDownloads } from "@/components/qr-downloads";
import { StatusBadge } from "@/components/status-badge";
import { requireUser } from "@/lib/auth";
import { formatEventDate, formatShortDate, formatTimeRange } from "@/lib/events/datetime";
import { categoryLabel } from "@/lib/events/schema";
import { getGuestCounts, getMyEvent } from "@/lib/events/queries";
import { getSiteUrl } from "@/lib/site-url";

export const metadata: Metadata = { title: "Event — Gather" };

const notices: Record<string, { tone: "success" | "error"; text: string }> = {
  created: { tone: "success", text: "Your event has been created." },
  saved: { tone: "success", text: "Changes saved." },
  published: { tone: "success", text: "Your event is published. Share the link or QR code with your guests." },
  draft: { tone: "success", text: "Your event is unpublished. Guests can no longer open the event page." },
  archived: { tone: "success", text: "Event archived. Its guest list and history are kept." },
  error: { tone: "error", text: "That change couldn't be saved. Only owners and admins can change an event." },
  picture: { tone: "error", text: "Your event was saved, but a picture couldn't be uploaded. Open Edit and add it again." },
};

export default async function EventPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; saved?: string; status?: string; error?: string; picture?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, user } = await requireUser(`/dashboard/events/${id}`);
  const result = await getMyEvent(supabase, user.id, id);
  if (!result) notFound();

  const { event, role } = result;
  const canManage = role === "owner" || role === "admin";
  const counts = await getGuestCounts(supabase, event.id);
  const siteUrl = await getSiteUrl();
  const publicUrl = `${siteUrl}/e/${event.slug}`;
  const isPublished = event.status === "published";
  const qrDataUrl = isPublished
    ? await QRCode.toDataURL(publicUrl, { width: 480, margin: 1, color: { dark: "#172033", light: "#ffffff" } })
    : null;

  const noticeKey = sp.picture === "failed" ? "picture" : sp.error ? "error" : sp.created ? "created" : sp.saved ? "saved" : sp.status;
  const notice = noticeKey ? notices[noticeKey] : undefined;

  const publish = setEventStatus.bind(null, event.id, "published");
  const unpublish = setEventStatus.bind(null, event.id, "draft");
  const archive = setEventStatus.bind(null, event.id, "archived");

  return (
    <>
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft size={16} /> Your events
      </Link>

      {event.hidden_at && (
        <div className="mt-5">
          <Alert>
            <b>Gather has hidden this event.</b> Guests can&apos;t open the invite or RSVP, and it can&apos;t be published.
            {event.hidden_reason ? ` Reason: ${event.hidden_reason}.` : ""} Contact Gather support if you think this is a mistake.
          </Alert>
        </div>
      )}

      {notice && (
        <div className="mt-5">
          <Alert tone={notice.tone}>{notice.text}</Alert>
        </div>
      )}

      <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={event.status} />
            {categoryLabel(event.category) && (
              <span className="text-xs font-medium uppercase tracking-[0.14em] text-muted">{categoryLabel(event.category)}</span>
            )}
          </div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{event.title}</h1>
        </div>

        {canManage && (
          <div className="flex flex-wrap gap-2.5">
            <Link
              href={`/dashboard/events/${event.id}/edit`}
              className={buttonClass("secondary")}
            >
              <Pencil size={15} /> Edit
            </Link>
            {event.status === "draft" && !event.hidden_at && (
              <form action={publish}>
                <SubmitButton pendingText="Publishing…">
                  <Send size={15} /> Publish
                </SubmitButton>
              </form>
            )}
            {event.status === "published" && (
              <form action={unpublish}>
                <SubmitButton variant="secondary" pendingText="Unpublishing…">
                  Unpublish
                </SubmitButton>
              </form>
            )}
            {event.status === "archived" ? (
              <form action={unpublish}>
                <SubmitButton variant="secondary" pendingText="Restoring…">
                  <RotateCcw size={15} /> Restore as draft
                </SubmitButton>
              </form>
            ) : (
              <form action={archive}>
                <SubmitButton variant="danger" pendingText="Archiving…">
                  <Archive size={15} /> Archive
                </SubmitButton>
              </form>
            )}
          </div>
        )}
      </div>

      {/* Each count opens the guest list, filtered */}
      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Coming", value: counts.accepted, cls: "bg-blue-50 text-brand-700", status: "" },
          { label: "Pending", value: counts.pending, cls: "bg-amber-50 text-amber-800", status: "pending" },
          { label: "Can't go", value: counts.declined, cls: "bg-slate-100 text-slate-700", status: "declined" },
          {
            label: event.capacity ? `Headcount / ${event.capacity}` : "Headcount",
            value: counts.headcount,
            cls: "bg-white text-ink border border-slate-100",
            status: "",
          },
        ].map((s) => (
          <Link
            key={s.label}
            href={`/dashboard/events/${event.id}/guests${s.status ? `?status=${s.status}` : ""}`}
            className={`rounded-2xl p-5 transition hover:-translate-y-0.5 hover:shadow-sm active:scale-[0.99] ${s.cls}`}
          >
            <p className="text-xs font-medium opacity-80">{s.label}</p>
            <p className="mt-2 text-3xl font-semibold">{s.value}</p>
          </Link>
        ))}
      </div>
      <Link
        href={`/dashboard/events/${event.id}/guests`}
        className="mt-4 flex min-h-14 items-center justify-between rounded-2xl border border-slate-100 bg-white px-5 shadow-sm transition hover:border-slate-200"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-brand-600">
            <Users size={18} />
          </span>
          <span>
            <span className="block font-semibold text-ink">Guest list</span>
            <span className="block text-xs text-muted">See who&apos;s coming, with their plus-ones</span>
          </span>
        </span>
        <ChevronRight size={18} className="text-muted" />
      </Link>
      <Link
        href={`/dashboard/events/${event.id}/team`}
        className="mt-3 flex min-h-14 items-center justify-between rounded-2xl border border-slate-100 bg-white px-5 shadow-sm transition hover:border-slate-200"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-brand-600">
            <UserCog size={18} />
          </span>
          <span>
            <span className="block font-semibold text-ink">Team</span>
            <span className="block text-xs text-muted">
              {role === "owner" ? "Add admins and check-in staff" : "See who's helping run this event"}
            </span>
          </span>
        </span>
        <ChevronRight size={18} className="text-muted" />
      </Link>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-ink">Details</h2>
          <dl className="mt-5 space-y-4 text-sm">
            <div className="flex gap-3">
              <CalendarDays size={18} className="mt-0.5 shrink-0 text-brand-600" />
              <div>
                <dt className="sr-only">Date</dt>
                <dd className="font-medium text-ink">{formatEventDate(event.starts_at, event.timezone)}</dd>
                <dd className="text-muted">
                  {formatTimeRange(event.starts_at, event.ends_at, event.timezone)}
                </dd>
              </div>
            </div>
            {(event.venue_name || event.venue_address) && (
              <div className="flex gap-3">
                <MapPin size={18} className="mt-0.5 shrink-0 text-brand-600" />
                <div>
                  <dt className="sr-only">Location</dt>
                  {event.venue_name && <dd className="font-medium text-ink">{event.venue_name}</dd>}
                  {event.venue_address && <dd className="text-muted">{event.venue_address}</dd>}
                </div>
              </div>
            )}
            {event.rsvp_deadline && (
              <div className="flex gap-3">
                <Clock size={18} className="mt-0.5 shrink-0 text-brand-600" />
                <div>
                  <dt className="font-medium text-ink">RSVP deadline</dt>
                  <dd className="text-muted">{formatShortDate(event.rsvp_deadline, event.timezone)}</dd>
                </div>
              </div>
            )}
            <div className="flex gap-3">
              <Users size={18} className="mt-0.5 shrink-0 text-brand-600" />
              <div>
                <dt className="font-medium text-ink">Guests</dt>
                <dd className="text-muted">
                  {event.capacity ? `Up to ${event.capacity} people` : "No capacity limit"} ·{" "}
                  {event.allow_plus_ones
                    ? `up to ${event.max_plus_ones} plus-one${event.max_plus_ones === 1 ? "" : "s"} each`
                    : "no plus-ones"}{" "}
                  · {event.allow_guest_edits ? "guests can change their RSVP" : "RSVPs are final"}{" "}
                  · {event.require_ticket ? "QR ticket at the door" : "confirmation number only"}
                </dd>
              </div>
            </div>
          </dl>
          {event.description && (
            <p className="mt-6 whitespace-pre-line border-t border-slate-100 pt-5 text-sm leading-6 text-ink">{event.description}</p>
          )}
        </section>

        <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-ink">Share with guests</h2>
          {isPublished && qrDataUrl ? (
            <>
              <p className="mt-1 text-sm text-muted">Guests scan this code or open the link to RSVP.</p>
              {/* eslint-disable-next-line @next/next/no-img-element -- data URL generated on the server */}
              <img src={qrDataUrl} alt={`QR code for ${event.title}`} className="mx-auto mt-5 h-48 w-48 rounded-xl border border-slate-100 p-2" />
              <p className="mt-4 break-all rounded-xl bg-canvas px-3 py-2.5 text-center text-xs text-ink">{publicUrl}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <CopyButton text={publicUrl} />
                <QrDownloads
                  url={publicUrl}
                  slug={event.slug}
                  title={event.title}
                  dateLine={`${formatEventDate(event.starts_at, event.timezone)} · ${formatTimeRange(event.starts_at, event.ends_at, event.timezone)}`}
                  placeLine={event.venue_name ?? undefined}
                />
                <a
                  href={`/e/${event.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonClass("secondary", "sm")}
                >
                  <ExternalLink size={15} /> View page
                </a>
              </div>
            </>
          ) : (
            <p className="mt-3 text-sm leading-6 text-muted">
              {event.status === "archived"
                ? "This event is archived, so its public page is closed."
                : "Publish your event to get a shareable link and QR code. Drafts are only visible to your team."}
            </p>
          )}
        </section>
      </div>
    </>
  );
}
