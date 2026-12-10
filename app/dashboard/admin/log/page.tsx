import { requireUser } from "@/lib/auth";
import { ACTION_LABELS, adminRpc, pageParam, type AdminLogRow, type Page } from "@/lib/admin";
import { Alert } from "@/components/ui";
import { Badge, MissingMigration, Pager, fmtDateTime } from "../ui";

const LOG_PAGE = 50;
const TONE: Record<AdminLogRow["action"], "red" | "green" | "amber" | "blue" | "slate"> = {
  disable_user: "red",
  enable_user: "green",
  hide_event: "amber",
  unhide_event: "blue",
  delete_event: "red",
};

export default async function AdminLog({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = pageParam((await searchParams).page);
  const { supabase } = await requireUser("/dashboard/admin/log");
  const { data, error, missing } = await adminRpc<Page<AdminLogRow>>(supabase, "admin_log", { p_limit: LOG_PAGE, p_offset: (page - 1) * LOG_PAGE });
  if (missing) return <MissingMigration />;
  if (error || !data) return <Alert>Couldn&apos;t load the log: {error?.message}</Alert>;

  return (
    <div>
      <p className="text-sm text-muted">Every change made by an admin, newest first.</p>
      <ol className="mt-4 divide-y divide-slate-100 rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
        {data.rows.map((r) => (
          <li key={r.id} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={TONE[r.action]}>{ACTION_LABELS[r.action] ?? r.action}</Badge>
                <span className="truncate text-sm font-medium text-ink">{r.target_label}</span>
              </div>
              {r.reason && <p className="mt-1 text-sm text-muted">“{r.reason}”</p>}
            </div>
            <p className="shrink-0 text-xs text-muted">
              {fmtDateTime(r.created_at)} · {r.admin_email ?? "removed admin"}
            </p>
          </li>
        ))}
        {data.rows.length === 0 && <li className="p-6 text-center text-sm text-muted">Nothing yet. Admin actions show up here.</li>}
      </ol>
      <Pager page={page} total={data.total} pageSize={LOG_PAGE} href={(p) => `/dashboard/admin/log?page=${p}`} />
    </div>
  );
}
