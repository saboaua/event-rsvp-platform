import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import {
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronDown,
  Mail,
  MailWarning,
  MapPin,
  Ticket,
  Users,
} from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { VifolioLogo } from "@/components/vifolio-logo";
import { Logo, buttonClass } from "@/components/ui";
import { formatEventDate, formatShortDate, formatTimeRange } from "@/lib/events/datetime";
import { loadRsvp, rsvpIsOpen } from "@/lib/rsvp/load";
import { ticketPayload, ticketToken } from "@/lib/rsvp/tokens";
import { updateRsvp } from "./actions";
import { displayAnswer, questionsSchema, type RsvpQuestion } from "@/lib/events/details";
import { EditRsvpForm } from "./edit-form";

// A private page: keep it out of search engines and don't leak its address to other sites.
export const metadata: Metadata = {
  title: "Your RSVP — Gather",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function RsvpPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ new?: string; updated?: string; emailed?: string }>;
}) {
  const { token } = await params;
  const sp = await searchParams;
  const rsvp = await loadRsvp(token);
  if (!rsvp) notFound();

  const { guest, participants, event } = rsvp;
  const going = guest.status === "accepted";
  const open = rsvpIsOpen(event);
  const canEdit = event.allow_guest_edits && open;
  const showTickets = going && event.require_ticket;
  const justSaved = sp.new === "1" || sp.updated === "1";
  const mapsUrl = event.venue_address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([event.venue_name, event.venue_address].filter(Boolean).join(", "))}`
    : null;

  const attendees = going
    ? [{ id: guest.id, name: `${guest.first_name} ${guest.last_name}`.trim() }, ...participants.map((p) => ({ id: p.id, name: `${p.first_name} ${p.last_name}`.trim() }))]
    : [];
  const tickets = showTickets
    ? await Promise.all(
        attendees.map(async (a) => ({
          ...a,
          qr: await QRCode.toDataURL(ticketPayload(ticketToken(token, a.id)), {
            errorCorrectionLevel: "Q",
            width: 520,
            margin: 1,
            color: { dark: "#172033", light: "#ffffff" },
          }),
        }))
      )
    : [];
  const parsedQs = questionsSchema.safeParse(event.rsvp_questions ?? []);
  const questions = (parsedQs.success ? parsedQs.data : []) as RsvpQuestion[];
  // "Your answers": per person for per-person questions, once for the rest.
  const answerRows = going
    ? [
        ...questions
          .filter((q) => !q.per_person)
          .map((q) => ({ who: null as string | null, q, a: displayAnswer(q, guest.answers?.[q.id]) })),
        ...attendees.flatMap((a, i) =>
          questions
            .filter((q) => q.per_person)
            .map((q) => ({ who: a.name, q, a: displayAnswer(q, i === 0 ? guest.answers?.[q.id] : participants[i - 1]?.answers?.[q.id]) }))
        ),
      ].filter((r) => r.a)
    : [];
  const maxGuests = Math.max(0, Math.min(event.max_plus_ones, event.spots_left === null ? event.max_plus_ones : event.spots_left - 1));

  return (
    <main className="min-h-dvh bg-canvas pb-[calc(2rem+var(--safe-bottom))]">
      <header className="mx-auto max-w-2xl px-5 pb-4 pt-[calc(1.5rem+var(--safe-top))]">
        <Logo />
      </header>

      <div className="mx-auto max-w-2xl space-y-5 px-4 sm:px-5">
        {/* Confirmation */}
        <section className="overflow-hidden rounded-[1.75rem] bg-white shadow-soft">
          <div className={`px-6 pb-7 pt-8 text-center sm:px-10 ${going ? "bg-gradient-to-b from-emerald-50 to-white" : "bg-gradient-to-b from-slate-50 to-white"}`}>
            <span
              className={`animate-pop-in mx-auto flex h-16 w-16 items-center justify-center rounded-full ${going ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-700"}`}
            >
              {going ? <Check size={32} strokeWidth={3} /> : <Mail size={28} />}
            </span>
            <h1 className="mt-5 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              {going ? `You're going, ${guest.first_name}!` : `Thanks for letting us know, ${guest.first_name}`}
            </h1>
            <p className="mt-2 text-muted">
              {going
                ? attendees.length > 1
                  ? `You and ${attendees.length - 1} ${attendees.length === 2 ? "guest" : "guests"} are on the list for ${event.title}.`
                  : `You're on the list for ${event.title}.`
                : `The host knows you can't make it to ${event.title}.`}
            </p>

            <div className="mx-auto mt-6 max-w-xs rounded-2xl border border-slate-200 bg-white px-5 py-4">
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted">Confirmation number</p>
              <p className="selectable mt-1 font-mono text-2xl font-bold tracking-[0.08em] text-ink">{guest.confirmation_code}</p>
              <div className="mt-3 flex justify-center">
                <CopyButton text={guest.confirmation_code} label="Copy number" />
              </div>
            </div>

            {justSaved && (
              <p className={`mx-auto mt-5 flex max-w-md items-start justify-center gap-2 text-sm ${sp.emailed === "1" ? "text-emerald-700" : "text-amber-700"}`}>
                {sp.emailed === "1" ? (
                  <>
                    <Mail size={16} className="mt-0.5 shrink-0" /> We sent {sp.updated === "1" ? "the update" : "a confirmation"} to {guest.email}.
                  </>
                ) : (
                  <>
                    <MailWarning size={16} className="mt-0.5 shrink-0" /> We couldn&apos;t send the email. Bookmark this page to come back to your RSVP.
                  </>
                )}
              </p>
            )}
          </div>

          <dl className="space-y-4 border-t border-slate-100 px-6 py-6 text-sm sm:px-10">
            <div className="flex gap-3">
              <CalendarDays size={18} className="mt-0.5 shrink-0 text-brand-600" />
              <div>
                <dt className="sr-only">When</dt>
                <dd className="font-medium text-ink">{formatEventDate(event.starts_at, event.timezone)}</dd>
                <dd className="text-muted">{formatTimeRange(event.starts_at, event.ends_at, event.timezone)}</dd>
              </div>
            </div>
            {(event.venue_name || event.venue_address) && (
              <div className="flex gap-3">
                <MapPin size={18} className="mt-0.5 shrink-0 text-brand-600" />
                <div>
                  <dt className="sr-only">Where</dt>
                  {event.venue_name && <dd className="font-medium text-ink">{event.venue_name}</dd>}
                  {event.venue_address && <dd className="text-muted">{event.venue_address}</dd>}
                  {mapsUrl && (
                    <dd>
                      <a href={mapsUrl} target="_blank" rel="noreferrer" className="font-semibold text-brand-600 hover:text-brand-700">
                        Open in Maps →
                      </a>
                    </dd>
                  )}
                </div>
              </div>
            )}
            {going && (
              <div className="flex gap-3">
                <Users size={18} className="mt-0.5 shrink-0 text-brand-600" />
                <div>
                  <dt className="font-medium text-ink">Your party</dt>
                  <dd className="text-muted">{attendees.map((a) => a.name).join(", ")}</dd>
                </div>
              </div>
            )}
          </dl>

          {answerRows.length > 0 && (
            <div className="border-t border-slate-100 px-6 py-5 text-sm sm:px-10">
              <p className="font-medium text-ink">Your answers</p>
              <dl className="mt-2 space-y-1.5">
                {answerRows.map((r, i) => (
                  <div key={i} className="flex flex-wrap gap-x-2">
                    <dt className="text-muted">
                      {r.who ? `${r.who} · ` : ""}
                      {r.q.label}{/[?:]$/.test(r.q.label) ? "" : ":"}
                    </dt>
                    <dd className="font-medium text-ink">{r.a}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {going && (
            <div className="flex flex-wrap justify-center gap-2.5 border-t border-slate-100 px-6 py-5">
              <a href={`/r/${token}/calendar.ics`} className={buttonClass("secondary")}>
                <CalendarPlus size={16} /> Add to calendar
              </a>
              <Link href={`/e/${event.slug}`} className={buttonClass("ghost")}>
                Event page
              </Link>
            </div>
          )}
        </section>

        {/* Tickets: only when the host checks guests in with QR codes */}
        {showTickets && (
          <section aria-labelledby="tickets-title" className="rounded-[1.75rem] bg-white p-6 shadow-soft sm:p-8">
            <div className="flex items-center gap-2">
              <Ticket size={18} className="text-brand-600" />
              <h2 id="tickets-title" className="font-semibold text-ink">
                Your {tickets.length === 1 ? "ticket" : `${tickets.length} tickets`}
              </h2>
            </div>
            <p className="mt-1 text-sm text-muted">
              Show {tickets.length === 1 ? "this code" : "each code"} at the door. Tip: take a screenshot in case you&apos;re offline.
            </p>
            <ul className="-mx-6 mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0">
              {tickets.map((t, i) => (
                <li key={t.id} className="w-64 shrink-0 snap-center rounded-2xl border border-slate-200 p-4 text-center sm:w-auto">
                  {/* eslint-disable-next-line @next/next/no-img-element -- QR generated on the server */}
                  <img src={t.qr} alt={`QR ticket for ${t.name}`} width={220} height={220} className="mx-auto h-auto w-full max-w-[220px]" />
                  <p className="mt-3 font-semibold text-ink">{t.name}</p>
                  <p className="text-xs text-muted">
                    Ticket {i + 1} of {tickets.length} · {guest.confirmation_code}
                  </p>
                </li>
              ))}
            </ul>
            {tickets.length > 1 && <p className="mt-2 text-center text-xs text-muted sm:hidden">Swipe to see every ticket</p>}
          </section>
        )}

        {/* Change RSVP */}
        {canEdit ? (
          <details className="group rounded-[1.75rem] bg-white shadow-soft [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between px-6 py-4 sm:px-8">
              <span>
                <span className="block font-semibold text-ink">Change my RSVP</span>
                {event.rsvp_deadline && (
                  <span className="block text-xs text-muted">Open until {formatShortDate(event.rsvp_deadline, event.timezone)}</span>
                )}
              </span>
              <ChevronDown size={18} className="text-muted transition group-open:rotate-180" />
            </summary>
            <div className="px-6 pb-6 sm:px-8">
              <EditRsvpForm
                action={updateRsvp.bind(null, token)}
                currentStatus={guest.status}
                currentParty={participants.map(({ first_name, last_name, answers }) => ({ first_name, last_name, answers: answers ?? {} }))}
                questions={questions}
                currentAnswers={guest.answers ?? {}}
                allowPlusOnes={event.allow_plus_ones}
                maxGuests={maxGuests}
              />
            </div>
          </details>
        ) : (
          <p className="px-2 text-center text-xs text-muted">
            {open ? "Need to change something? Contact the host." : "RSVPs for this event are closed."}
          </p>
        )}

        {/* Cross-promotion */}
        <section aria-labelledby="more-title" className="pt-4">
          <h2 id="more-title" className="px-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted">
            From the makers of Gather
          </h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <Link href="/signup" className="group flex flex-col rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-100 transition hover:-translate-y-0.5 hover:shadow-soft">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-white">
                <CalendarDays size={20} />
              </span>
              <p className="mt-4 font-semibold text-ink">Hosting something soon?</p>
              <p className="mt-1 flex-1 text-sm leading-6 text-muted">
                Create an event page like this one with Gather: RSVPs, plus-ones, QR tickets and a live guest list. Free to start.
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 group-hover:gap-2.5 group-hover:transition-all">
                Create your event <ArrowRight size={15} />
              </span>
            </Link>
            <Link href="/vifolio" className="group flex flex-col rounded-3xl bg-slate-900 p-6 text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-soft">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white p-1.5">
                <VifolioLogo className="h-auto w-full" alt="" />
              </span>
              <p className="mt-4 font-semibold">Every trip, receipt and bill, in one place</p>
              <p className="mt-1 flex-1 text-sm leading-6 text-slate-300">
                Vifolio scans receipts in AWG and USD, counts your cash, and keeps budgets, bills and trips in order.
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-200 group-hover:gap-2.5 group-hover:transition-all">
                Discover Vifolio <ArrowRight size={15} />
              </span>
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
