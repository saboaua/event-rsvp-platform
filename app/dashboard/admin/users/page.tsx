import { requireUser } from "@/lib/auth";
import { PAGE_SIZE, adminRpc, pageParam, type AdminUser, type Page } from "@/lib/admin";
import { Alert } from "@/components/ui";
import { setUserDisabled } from "../actions";
import { ActionDialog } from "../action-dialog";
import { Badge, MissingMigration, Pager, SearchBox, fmtDate } from "../ui";

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const params = await searchParams;
  const q = (params.q ?? "").slice(0, 100);
  const page = pageParam(params.page);
  const { supabase, user: me } = await requireUser("/dashboard/admin/users");
  const { data, error, missing } = await adminRpc<Page<AdminUser>>(supabase, "admin_users", {
    p_search: q,
    p_limit: PAGE_SIZE,
    p_offset: (page - 1) * PAGE_SIZE,
  });
  if (missing) return <MissingMigration />;
  if (error || !data) return <Alert>Couldn&apos;t load accounts: {error?.message}</Alert>;

  const href = (p: number) => `/dashboard/admin/users?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`;

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchBox q={q} placeholder="Search name or email" />
        <p className="text-sm text-muted">
          {data.total.toLocaleString("en-US")} {data.total === 1 ? "account" : "accounts"}
        </p>
      </div>

      <ul className="mt-4 space-y-3">
        {data.rows.map((u) => (
          <li key={u.id} className={`rounded-2xl bg-white p-4 shadow-sm ring-1 sm:p-5 ${u.disabled_at ? "ring-red-200" : "ring-slate-200/70"}`}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate font-semibold text-ink">{u.full_name || u.email.split("@")[0]}</p>
                  {u.is_admin && <Badge tone="blue">Admin</Badge>}
                  {u.disabled_at && <Badge tone="red">Disabled</Badge>}
                  {!u.email_confirmed_at && <Badge tone="amber">Email not confirmed</Badge>}
                </div>
                <p className="truncate text-sm text-muted">{u.email}</p>
                <p className="mt-1 text-xs text-muted">
                  Joined {fmtDate(u.created_at)} · Last login {fmtDate(u.last_sign_in_at)} · {u.events_count} {u.events_count === 1 ? "event" : "events"}
                </p>
                {u.disabled_at && (
                  <p className="mt-1 text-xs text-red-700">
                    Disabled {fmtDate(u.disabled_at)}
                    {u.disabled_reason ? `: ${u.disabled_reason}` : ""}
                  </p>
                )}
              </div>
              {!u.is_admin && u.id !== me.id && (
                <div className="shrink-0">
                  {u.disabled_at ? (
                    <ActionDialog
                      trigger="Enable"
                      title={`Enable ${u.email}?`}
                      description="They can log in again. Events that were hidden stay hidden until you un-hide them on the Events tab."
                      confirmLabel="Enable account"
                      action={setUserDisabled.bind(null, u.id, false)}
                    />
                  ) : (
                    <ActionDialog
                      trigger="Disable"
                      triggerVariant="danger"
                      title={`Disable ${u.email}?`}
                      description="They're logged out within the hour and can't log in or create events. Nothing is deleted, and you can enable the account again."
                      confirmLabel="Disable account"
                      danger
                      askReason
                      checkbox={u.events_count > 0 ? { name: "hide_events", label: `Also hide their ${u.events_count} ${u.events_count === 1 ? "event" : "events"} from guests` } : undefined}
                      action={setUserDisabled.bind(null, u.id, true)}
                    />
                  )}
                </div>
              )}
            </div>
          </li>
        ))}
        {data.rows.length === 0 && <li className="rounded-2xl bg-white p-6 text-center text-sm text-muted">No accounts match.</li>}
      </ul>
      <Pager page={page} total={data.total} pageSize={PAGE_SIZE} href={href} />
    </div>
  );
}
