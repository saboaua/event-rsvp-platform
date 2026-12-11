import Link from "next/link";
import { CalendarDays, EyeOff, UserRound, Users } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { adminRpc, type AdminStats } from "@/lib/admin";
import { Alert } from "@/components/ui";
import { Badge, MissingMigration, fmtDate } from "./ui";

export default async function AdminOverview() {
  const { supabase } = await requireUser("/dashboard/admin");
  const { data: s, error, missing } = await adminRpc<AdminStats>(supabase, "admin_stats");
  if (missing) return <MissingMigration />;
  if (error || !s) return <Alert>Couldn&apos;t load the numbers: {error?.message}</Alert>;

  const cards = [
    { label: "Accounts", value: s.users, sub: `+${s.users_7d} this week · +${s.users_30d} in 30 days`, Icon: UserRound, href: "/dashboard/admin/users" },
    { label: "Events", value: s.events, sub: `${s.events_upcoming} upcoming · ${s.events_published} published`, Icon: CalendarDays, href: "/dashboard/admin/events" },
    { label: "RSVPs", value: s.rsvps, sub: `+${s.rsvps_7d} this week`, Icon: Users },
    { label: "People coming", value: s.people_coming, sub: "Guests plus their plus-ones" },
  ];

  return (
    <div className="space-y-6">
      <section aria-label="Totals" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(({ label, value, sub, href }) => {
          const body = (
            <>
              <p className="text-sm text-muted">{label}</p>
              <p className="mt-1 text-3xl font-semibold tracking-tight text-ink">{value.toLocaleString("en-US")}</p>
              <p className="mt-1 text-xs text-muted">{sub}</p>
            </>
          );
          return href ? (
            <Link key={label} href={href} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 transition hover:ring-slate-300 sm:p-5">
              {body}
            </Link>
          ) : (
            <div key={label} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 sm:p-5">
              {body}
            </div>
          );
        })}
      </section>

      {(s.events_hidden > 0 || s.disabled_users > 0) && (
        <div className="flex flex-wrap gap-2 text-sm">
          {s.events_hidden > 0 && (
            <Link href="/dashboard/admin/events?filter=hidden" className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 font-medium text-amber-800">
              <EyeOff size={14} /> {s.events_hidden} hidden {s.events_hidden === 1 ? "event" : "events"}
            </Link>
          )}
          {s.disabled_users > 0 && (
            <Link href="/dashboard/admin/users" className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 font-medium text-red-700">
              {s.disabled_users} disabled {s.disabled_users === 1 ? "account" : "accounts"}
            </Link>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-ink">Newest accounts</h2>
            <Link href="/dashboard/admin/users" className="text-sm font-medium text-brand-600">See all</Link>
          </div>
          <ul className="mt-3 divide-y divide-slate-100">
            {s.recent_users.map((u) => (
              <li key={u.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">{u.full_name || u.email}</p>
                  {u.full_name && <p className="truncate text-xs text-muted">{u.email}</p>}
                </div>
                <span className="shrink-0 text-xs text-muted">{fmtDate(u.created_at)}</span>
              </li>
            ))}
            {s.recent_users.length === 0 && <li className="py-3 text-sm text-muted">No accounts yet.</li>}
          </ul>
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-ink">Newest events</h2>
            <Link href="/dashboard/admin/events" className="text-sm font-medium text-brand-600">See all</Link>
          </div>
          <ul className="mt-3 divide-y divide-slate-100">
            {s.recent_events.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">{e.title}</p>
                  <p className="truncate text-xs text-muted">{e.owner_email}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {e.hidden_at ? <Badge tone="amber">Hidden</Badge> : <Badge tone={e.status === "published" ? "green" : "slate"}>{e.status === "published" ? "Published" : "Draft"}</Badge>}
                  <span className="hidden text-xs text-muted sm:inline">{fmtDate(e.created_at)}</span>
                </div>
              </li>
            ))}
            {s.recent_events.length === 0 && <li className="py-3 text-sm text-muted">No events yet.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}
