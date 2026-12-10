import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, CalendarPlus, MapPin, Plus } from "lucide-react";
import { Alert, buttonClass } from "@/components/ui";
import { StatusBadge } from "@/components/status-badge";
import { describeDbError, requireUser } from "@/lib/auth";
import { formatShortDate } from "@/lib/events/datetime";
import { categoryLabel } from "@/lib/events/schema";
import { listMyEvents, type DashboardEvent } from "@/lib/events/queries";

export const metadata: Metadata = { title: "Your events — Gather" };

function EventCard({ event }: { event: DashboardEvent }) {
  return (
    <Link
      href={`/dashboard/events/${event.id}`}
      className="group flex flex-col rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-soft"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted">{categoryLabel(event.category) ?? "Event"}</p>
        <StatusBadge status={event.status} />
      </div>
      <h3 className="mt-3 text-lg font-semibold leading-snug text-ink group-hover:text-brand-700">{event.title}</h3>
      <div className="mt-4 space-y-1.5 text-sm text-muted">
        <p className="flex items-center gap-2">
          <CalendarDays size={15} className="shrink-0" /> {formatShortDate(event.starts_at, event.timezone)}
        </p>
        {event.venue_name && (
          <p className="flex items-center gap-2">
            <MapPin size={15} className="shrink-0" /> <span className="truncate">{event.venue_name}</span>
          </p>
        )}
      </div>
      {event.role !== "owner" && (
        <p className="mt-4 text-xs font-medium text-brand-700">
          You&apos;re {event.role === "admin" ? "an admin" : "check-in staff"}
        </p>
      )}
    </Link>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ left?: string }> }) {
  const { left } = await searchParams;
  const { supabase, user } = await requireUser();
  const { events, error } = await listMyEvents(supabase, user.id);

  const active = events.filter((e) => e.status !== "archived");
  const archived = events.filter((e) => e.status === "archived");

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Your events</h1>
          <p className="mt-1.5 text-sm text-muted">Create events, share them, and keep track of who&apos;s coming.</p>
        </div>
        <Link href="/dashboard/events/new" className={buttonClass("primary", "md", "hidden sm:inline-flex")}>
          <Plus size={17} /> New event
        </Link>
      </div>

      {left === "1" && (
        <div className="mt-6">
          <Alert tone="success">You left the event team. It no longer shows on your dashboard.</Alert>
        </div>
      )}

      {error && (
        <div className="mt-8">
          <Alert>{describeDbError(error)}</Alert>
        </div>
      )}

      {!error && events.length === 0 && (
        <div className="mt-10 rounded-[1.75rem] border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-brand-600">
            <CalendarPlus size={26} />
          </span>
          <h2 className="mt-5 text-lg font-semibold text-ink">Create your first event</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">
            Add the details, publish it, and share the link or QR code with your guests.
          </p>
          <Link
            href="/dashboard/events/new"
            className={buttonClass("primary", "md", "mt-6")}
          >
            <Plus size={17} /> New event
          </Link>
        </div>
      )}

      {active.length > 0 && (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {active.map((e) => (
            <EventCard key={e.id} event={e} />
          ))}
        </div>
      )}

      {archived.length > 0 && (
        <>
          <h2 className="mt-14 text-sm font-semibold uppercase tracking-[0.14em] text-muted">Archived</h2>
          <div className="mt-4 grid gap-5 opacity-80 sm:grid-cols-2 lg:grid-cols-3">
            {archived.map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
