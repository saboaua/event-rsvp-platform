import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Mail, MessageCircle, Phone, Search, UserPlus, Users, X } from "lucide-react";
import { PrintButton } from "@/components/print-button";
import { Alert, inputClass } from "@/components/ui";
import { describeDbError, requireUser } from "@/lib/auth";
import { formatEventDate, formatShortDate } from "@/lib/events/datetime";
import { getMyEvent } from "@/lib/events/queries";
import { answerTotals, fullName, getGuestList, summarize, whatsappLink, type GuestRow, type GuestStatus } from "@/lib/guests";
import { displayAnswer, questionsSchema, type RsvpQuestion } from "@/lib/events/details";

export const metadata: Metadata = { title: "Guest list — Gather" };

type Tab = "accepted" | "declined" | "pending" | "all";
const TABS: { key: Tab; label: string }[] = [
  { key: "accepted", label: "Coming" },
  { key: "declined", label: "Can't go" },
  { key: "pending", label: "Pending" },
  { key: "all", label: "All" },
];

const statusBadge: Record<GuestStatus, { label: string; cls: string }> = {
  accepted: { label: "Coming", cls: "bg-emerald-50 text-emerald-700" },
  declined: { label: "Can't go", cls: "bg-slate-100 text-slate-600" },
  pending: { label: "Pending", cls: "bg-amber-50 text-amber-800" },
};

function matches(g: GuestRow, q: string) {
  if (!q) return true;
  const hay = [fullName(g), g.email, g.phone, g.confirmation_code, ...g.plus_ones.map(fullName)].join(" ").toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((word) => hay.includes(word));
}

export default async function GuestListPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string; q?: string; sort?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, user } = await requireUser(`/dashboard/events/${id}/guests`);
  const found = await getMyEvent(supabase, user.id, id);
  if (!found) notFound();
  const { event } = found;

  const tab: Tab = TABS.some((t) => t.key === sp.status) ? (sp.status as Tab) : "accepted";
  const q = (sp.q ?? "").trim().slice(0, 100);
  const sort = sp.sort === "recent" ? "recent" : "name";

  const { guests, error } = await getGuestList(supabase, event.id);
  const summary = summarize(guests);
  const parsedQs = questionsSchema.safeParse(event.rsvp_questions ?? []);
  const questions = (parsedQs.success ? parsedQs.data : []) as RsvpQuestion[];
  const totals = answerTotals(guests, questions);
  const answerLine = (answers: Record<string, string>, perPerson: boolean) =>
    questions
      .filter((q) => q.per_person === perPerson || (perPerson === false && !q.per_person))
      .map((q) => ({ q, a: displayAnswer(q, answers[q.id]) }))
      .filter((x) => x.a);
  const countFor = (t: Tab) => (t === "all" ? guests.length : guests.filter((g) => g.status === t).length);

  const rows = guests
    .filter((g) => (tab === "all" || g.status === tab) && matches(g, q))
    .sort((a, b) =>
      sort === "recent"
        ? (b.responded_at ?? b.created_at).localeCompare(a.responded_at ?? a.created_at)
        : fullName(a).localeCompare(fullName(b), undefined, { sensitivity: "base" })
    );
  const shownPeople = rows.reduce((n, g) => n + 1 + (g.status === "accepted" ? g.plus_ones.length : 0), 0);

  const href = (next: Partial<{ status: Tab; q: string; sort: string }>) => {
    const p = new URLSearchParams();
    const s = next.status ?? tab;
    const query = next.q ?? q;
    const so = next.sort ?? sort;
    if (s !== "accepted") p.set("status", s);
    if (query) p.set("q", query);
    if (so !== "name") p.set("sort", so);
    const str = p.toString();
    return `/dashboard/events/${event.id}/guests${str ? `?${str}` : ""}`;
  };

  return (
    <div className="mx-auto max-w-4xl">
      <Link href={`/dashboard/events/${event.id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink print:hidden">
        <ArrowLeft size={16} /> {event.title}
      </Link>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Guest list</h1>
          <p className="mt-1 text-sm text-muted">
            {event.title} · {formatEventDate(event.starts_at, event.timezone)}
          </p>
        </div>
        <PrintButton />
      </div>

      {error ? (
        <div className="mt-6">
          <Alert>{describeDbError(error)}</Alert>
        </div>
      ) : (
        <>
          {/* Who's coming, in one line */}
          <div className="mt-6 rounded-2xl bg-gradient-to-br from-brand-600 to-indigo-600 p-5 text-white shadow-sm sm:p-6 print:border print:border-slate-300 print:bg-none print:text-ink print:shadow-none">
            <p className="text-sm font-medium text-blue-100 print:text-muted">Coming to your event</p>
            <p className="mt-1 text-4xl font-semibold tracking-tight">
              {summary.coming} {summary.coming === 1 ? "person" : "people"}
              {event.capacity ? <span className="text-xl font-medium text-blue-100 print:text-muted"> of {event.capacity}</span> : null}
            </p>
            <p className="mt-1 text-sm text-blue-100 print:text-muted">
              {summary.acceptedRsvps} {summary.acceptedRsvps === 1 ? "RSVP" : "RSVPs"} + {summary.plusOnes}{" "}
              {summary.plusOnes === 1 ? "plus-one" : "plus-ones"}
              {event.capacity ? ` · ${Math.max(event.capacity - summary.coming, 0)} spots left` : ""}
            </p>
          </div>

          {totals.length > 0 && summary.acceptedRsvps > 0 && (
            <section aria-labelledby="answers-title" className="mt-4 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm print:shadow-none">
              <h2 id="answers-title" className="font-semibold text-ink">Answers from people coming</h2>
              <ul className="mt-3 space-y-3">
                {totals.map(({ q, counts, answered, asked }) => (
                  <li key={q.id}>
                    <p className="text-sm font-medium text-ink">{q.label}</p>
                    {counts.length > 0 ? (
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {counts.map((c) => (
                          <span key={c.label} className="rounded-full bg-blue-50 px-3 py-1 text-sm text-brand-700">
                            {c.label} <span className="font-semibold">{c.n}</span>
                          </span>
                        ))}
                        {asked - answered > 0 && <span className="rounded-full bg-slate-100 px-3 py-1 text-sm text-muted">No answer {asked - answered}</span>}
                      </div>
                    ) : (
                      <p className="mt-0.5 text-sm text-muted">
                        {answered} of {asked} answered{answered > 0 ? " · see each guest below" : ""}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Tabs */}
          <nav aria-label="Filter guests" className="-mx-4 mt-6 overflow-x-auto px-4 print:hidden">
            <ul className="flex min-w-max gap-2">
              {TABS.map((t) => {
                const active = t.key === tab;
                return (
                  <li key={t.key}>
                    <Link
                      href={href({ status: t.key })}
                      aria-current={active ? "page" : undefined}
                      className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition ${
                        active ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-slate-200 hover:ring-slate-300"
                      }`}
                    >
                      {t.label}
                      <span className={`rounded-full px-1.5 text-xs ${active ? "bg-white/20" : "bg-slate-100 text-muted"}`}>{countFor(t.key)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Search + sort (plain GET form: works without JavaScript, and the URL can be bookmarked) */}
          <form action={`/dashboard/events/${event.id}/guests`} className="mt-4 flex flex-col gap-3 sm:flex-row print:hidden">
            {tab !== "accepted" && <input type="hidden" name="status" value={tab} />}
            <div className="relative flex-1">
              <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="search"
                name="q"
                defaultValue={q}
                placeholder="Search name, email or number"
                aria-label="Search guests"
                className={`${inputClass} pl-10`}
              />
            </div>
            <div className="flex gap-2">
              <select name="sort" defaultValue={sort} aria-label="Sort" className={`${inputClass} sm:w-44`}>
                <option value="name">A–Z</option>
                <option value="recent">Latest replies</option>
              </select>
              <button type="submit" className="min-h-11 shrink-0 rounded-xl bg-ink px-4 text-sm font-semibold text-white hover:bg-slate-700">
                Search
              </button>
            </div>
          </form>
          {q && (
            <p className="mt-3 flex items-center gap-2 text-sm text-muted print:hidden">
              {rows.length} {rows.length === 1 ? "match" : "matches"} for “{q}”
              <Link href={href({ q: "" })} className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:text-brand-700">
                <X size={14} /> Clear
              </Link>
            </p>
          )}

          {/* List */}
          {rows.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-muted">
                <Users size={22} />
              </span>
              <p className="mt-4 font-semibold text-ink">
                {q ? "No guests match your search" : tab === "accepted" ? "No one has said yes yet" : "Nobody here yet"}
              </p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
                {q
                  ? "Try a first name, part of an email or a confirmation number."
                  : event.status === "published"
                    ? "Share your event link or QR code. Replies show up here as they come in."
                    : "Publish the event and share its link to start collecting RSVPs."}
              </p>
            </div>
          ) : (
            <>
              <p className="mt-6 text-xs font-medium uppercase tracking-[0.12em] text-muted">
                {rows.length} {rows.length === 1 ? "reply" : "replies"}
                {tab === "accepted" || tab === "all" ? ` · ${shownPeople} ${shownPeople === 1 ? "person" : "people"}` : ""}
              </p>
              <ul className="mt-2 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm print:shadow-none">
                {rows.map((g) => {
                  const wa = whatsappLink(g.phone);
                  const badge = statusBadge[g.status];
                  const party = g.status === "accepted" ? 1 + g.plus_ones.length : 0;
                  return (
                    <li key={g.id} className="break-inside-avoid px-4 py-4 sm:px-5">
                      <div className="flex items-start gap-3">
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                            g.status === "accepted" ? "bg-blue-50 text-brand-700" : "bg-slate-100 text-slate-600"
                          }`}
                          aria-hidden
                        >
                          {(g.first_name[0] ?? "").toUpperCase()}
                          {(g.last_name[0] ?? "").toUpperCase()}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <p className="font-semibold text-ink">{fullName(g)}</p>
                            {tab === "all" && <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${badge.cls}`}>{badge.label}</span>}
                            {party > 1 && (
                              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">Party of {party}</span>
                            )}
                            {g.checked_in && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                <CheckCircle2 size={11} /> Checked in
                              </span>
                            )}
                          </div>

                          {g.status === "accepted" && g.plus_ones.length > 0 && (
                            <ul className="mt-1.5 space-y-0.5">
                              {g.plus_ones.map((p) => (
                                <li key={p.id} className="text-sm text-ink">
                                  <span className="flex items-center gap-1.5">
                                    <UserPlus size={13} className="shrink-0 text-muted" /> {fullName(p)}
                                  </span>
                                  {answerLine(p.answers, true).length > 0 && (
                                    <span className="ml-5 block text-xs text-muted">
                                      {answerLine(p.answers, true).map(({ q, a }) => `${q.label}${/[?:]$/.test(q.label) ? "" : ":"} ${a}`).join(" · ")}
                                    </span>
                                  )}
                                </li>
                              ))}
                            </ul>
                          )}

                          {g.status === "accepted" && Object.keys(g.answers).length > 0 && (
                            <dl className="mt-2 space-y-0.5 rounded-lg bg-canvas px-3 py-2 text-xs">
                              {questions
                                .map((q) => ({ q, a: displayAnswer(q, g.answers[q.id]) }))
                                .filter((x) => x.a)
                                .map(({ q, a }) => (
                                  <div key={q.id} className="flex flex-wrap gap-x-1.5">
                                    <dt className="text-muted">
                                      {q.per_person ? `${g.first_name} · ` : ""}
                                      {q.label}{/[?:]$/.test(q.label) ? "" : ":"}
                                    </dt>
                                    <dd className="font-medium text-ink">{a}</dd>
                                  </div>
                                ))}
                            </dl>
                          )}
                          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
                            {g.confirmation_code && <span className="font-mono font-semibold text-ink/70">{g.confirmation_code}</span>}
                            {g.responded_at && <span>Replied {formatShortDate(g.responded_at, event.timezone)}</span>}
                          </div>
                          <div className="mt-2 flex flex-wrap gap-2 print:hidden">
                            {g.email && (
                              <a href={`mailto:${g.email}`} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-slate-50 px-3 text-xs font-medium text-ink hover:bg-slate-100">
                                <Mail size={13} /> <span className="max-w-[14rem] truncate">{g.email}</span>
                              </a>
                            )}
                            {g.phone && (
                              <a href={`tel:${g.phone.replace(/[^\d+]/g, "")}`} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-slate-50 px-3 text-xs font-medium text-ink hover:bg-slate-100">
                                <Phone size={13} /> {g.phone}
                              </a>
                            )}
                            {wa && (
                              <a href={wa} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-emerald-50 px-3 text-xs font-medium text-emerald-800 hover:bg-emerald-100">
                                <MessageCircle size={13} /> WhatsApp
                              </a>
                            )}
                          </div>
                          {/* On paper: contact details as plain text */}
                          <p className="mt-1 hidden text-xs text-muted print:block">{[g.email, g.phone].filter(Boolean).join(" · ")}</p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-4 hidden text-xs text-muted print:block">Printed {formatShortDate(new Date().toISOString(), event.timezone)}</p>
            </>
          )}
        </>
      )}
    </div>
  );
}
