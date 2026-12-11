import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { EVENT_FILTERS, PAGE_SIZE, adminRpc, pageParam, type AdminEvent, type EventFilter, type Page } from "@/lib/admin";
import { Alert } from "@/components/ui";
import { deleteEvent, setEventHidden } from "../actions";
import { ActionDialog } from "../action-dialog";
import { Badge, MissingMigration, Pager, SearchBox, fmtDate } from "../ui";

const FILTER_LABELS: Record<EventFilter, string> = { all: "All", upcoming: "Upcoming", published: "Published", draft: "Drafts", hidden: "Hidden" };

export default async function AdminEvents({ searchParams }: { searchParams: Promise<{ q?: string; page?: string; filter?: string }> }) {
  const params = await searchParams;
  const q = (params.q ?? "").slice(0, 100);
  const page = pageParam(params.page);
  const filter: EventFilter = (EVENT_FILTERS as readonly string[]).includes(params.filter ?? "") ? (params.filter as EventFilter) : "all";
  const { supabase } = await requireUser("/dashboard/admin/events");
  const { data, error, missing } = await adminRpc<Page<AdminEvent>>(supabase, "admin_events", {
    p_search: q,
    p_filter: filter,
    p_limit: PAGE_SIZE,
    p_offset: (page - 1) * PAGE_SIZE,
  });
  if (missing) return <MissingMigration />;
  if (error || !data) return <Alert>Couldn&apos;t load events: {error?.message}</Alert>;

  const query = (over: Record<string, string>) => {
    const p = new URLSearchParams({ ...(q ? { q } : {}), ...(filter !== "all" ? { filter } : {}), ...over });
    if (p.get("filter") === "all") p.delete("filter");
    if (p.get("page") === "1") p.delete("page");
    const s = p.toString();
    return `/dashboard/admin/events${s ? `?${s}` : ""}`;
  };

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchBox q={q} placeholder="Search title, link, place or owner" hidden={filter !== "all" ? { filter } : undefined} />
        <p className="text-sm text-muted">
          {data.total.toLocaleString("en-US")} {data.total === 1 ? "event" : "events"}
        </p>
      </div>

      <div className="-mx-4 mt-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="flex w-max gap-2">
          {EVENT_FILTERS.map((f) => (
            <Link
              key={f}
              href={query({ filter: f, page: "1" })}
              aria-current={f === filter ? "page" : undefined}
              className={`flex min-h-9 items-center rounded-full px-3.5 text-sm font-medium ring-1 transition ${
                f === filter ? "bg-brand-600 text-white ring-brand-600" : "bg-white text-ink ring-slate-200 hover:ring-slate-300"
              }`}
            >
              {FILTER_LABELS[f]}
            </Link>
          ))}
        </div>
      </div>

      <ul className="mt-4 space-y-3">
        {data.rows.map((e) => (
          <li key={e.id} className={`rounded-2xl bg-white p-4 shadow-sm ring-1 sm:p-5 ${e.hidden_at ? "ring-amber-200" : "ring-slate-200/70"}`}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate font-semibold text-ink">{e.title}</p>
                  {e.hidden_at ? (
                    <Badge tone="amber">Hidden</Badge>
                  ) : (
                    <Badge tone={e.status === "published" ? "green" : "slate"}>{e.status === "published" ? "Published" : e.status === "draft" ? "Draft" : "Archived"}</Badge>
                  )}
                </div>
                <p className="mt-0.5 truncate text-sm text-muted">
                  {fmtDate(e.starts_at)}
                  {e.venue_name ? ` · ${e.venue_name}` : ""}
                </p>
                <p className="mt-1 text-xs text-muted">
                  By {e.owner_name ? `${e.owner_name} (${e.owner_email})` : e.owner_email}
                  {e.owner_disabled_at ? " · account disabled" : ""} · {e.rsvps} {e.rsvps === 1 ? "reply" : "replies"} · {e.coming} coming · created {fmtDate(e.created_at)}
                </p>
                {e.hidden_at && (
                  <p className="mt-1 text-xs text-amber-800">
                    Hidden {fmtDate(e.hidden_at)}
                    {e.hidden_reason ? `: ${e.hidden_reason}` : ""}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                {e.status === "published" && !e.hidden_at && (
                  <a href={`/e/${e.slug}`} target="_blank" rel="noopener" className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-brand-600 hover:bg-blue-50">
                    View <ExternalLink size={14} />
                  </a>
                )}
                {e.hidden_at ? (
                  <ActionDialog
                    trigger="Un-hide"
                    title={`Un-hide “${e.title}”?`}
                    description="It goes back to how it was before you hid it. If it was published, guests can open the invite and RSVP again."
                    confirmLabel="Un-hide event"
                    action={setEventHidden.bind(null, e.id, false)}
                  />
                ) : (
                  <ActionDialog
                    trigger="Hide"
                    title={`Hide “${e.title}”?`}
                    description="Guests can't open the invite or RSVP, and the owner can't publish it again. Nothing is deleted. The owner sees that Gather hid it."
                    confirmLabel="Hide event"
                    askReason
                    action={setEventHidden.bind(null, e.id, true)}
                  />
                )}
                <ActionDialog
                  trigger="Delete"
                  triggerVariant="danger"
                  title={`Delete “${e.title}”?`}
                  description={
                    <>
                      This removes the event, its {e.rsvps} {e.rsvps === 1 ? "reply" : "replies"}, team and pictures for good. <b className="text-ink">It can&apos;t be undone.</b> Hiding is usually enough.
                    </>
                  }
                  confirmLabel="Delete for good"
                  danger
                  askReason
                  typeToConfirm={e.title}
                  action={deleteEvent.bind(null, e.id, e.title)}
                />
              </div>
            </div>
          </li>
        ))}
        {data.rows.length === 0 && <li className="rounded-2xl bg-white p-6 text-center text-sm text-muted">No events match.</li>}
      </ul>
      <Pager page={page} total={data.total} pageSize={PAGE_SIZE} href={(p) => query({ page: String(p) })} />
    </div>
  );
}
