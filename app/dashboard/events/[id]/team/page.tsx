import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Crown, ShieldCheck, ScanLine } from "lucide-react";
import { Alert } from "@/components/ui";
import { isMissingSchema, requireUser } from "@/lib/auth";
import { getMyEvent } from "@/lib/events/queries";
import { ROLE_INFO, getTeam, type TeamRole } from "@/lib/team";
import { addMember, changeRole, leaveEvent, removeMember } from "./actions";
import { AddMemberForm, ConfirmAction, RoleSelect } from "./team-controls";

export const metadata: Metadata = { title: "Team — Gather" };

const roleIcon: Record<TeamRole, typeof Crown> = { owner: Crown, admin: ShieldCheck, checkin_staff: ScanLine };

export default async function TeamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await requireUser(`/dashboard/events/${id}/team`);
  const found = await getMyEvent(supabase, user.id, id);
  if (!found) notFound();
  const { event, role: myRole } = found;
  const isOwner = myRole === "owner";

  const { team, error } = await getTeam(supabase, event.id);

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/dashboard/events/${event.id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft size={16} /> {event.title}
      </Link>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Team</h1>
      <p className="mt-1 text-sm text-muted">People who help you run this event.</p>

      {error ? (
        <div className="mt-6">
          <Alert>
            {isMissingSchema(error) || error.code === "PGRST202"
              ? "Team management isn't set up yet. Run supabase/migrations/005_team.sql in the Supabase SQL Editor."
              : "The team couldn't be loaded. Please try again."}
          </Alert>
        </div>
      ) : (
        <>
          {isOwner && (
            <section className="mt-6 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="font-semibold text-ink">Add someone</h2>
              <p className="mt-1 text-sm text-muted">They need a Gather account. They&apos;ll get a notification and see the event on their dashboard.</p>
              <div className="mt-5">
                <AddMemberForm action={addMember.bind(null, event.id)} />
              </div>
            </section>
          )}

          <section className="mt-6">
            <h2 className="px-1 text-xs font-semibold uppercase tracking-[0.12em] text-muted">
              {team.length} {team.length === 1 ? "person" : "people"}
            </h2>
            <ul className="mt-2 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
              {team.map((m) => {
                const Icon = roleIcon[m.role];
                const isMe = m.user_id === user.id;
                return (
                  <li key={m.user_id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-brand-700" aria-hidden>
                        {m.name.slice(0, 1).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink">
                          {m.name} {isMe && <span className="font-normal text-muted">(you)</span>}
                        </p>
                        <p className="truncate text-xs text-muted">{m.email ?? ROLE_INFO[m.role].can}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 pl-[3.25rem] sm:pl-0">
                      {isOwner && !m.is_owner ? (
                        <>
                          <RoleSelect action={changeRole.bind(null, event.id, m.user_id)} role={m.role} name={m.name} />
                          <ConfirmAction action={removeMember.bind(null, event.id, m.user_id)} label="Remove" confirmLabel="Remove" />
                        </>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-ink">
                          <Icon size={13} /> {ROLE_INFO[m.role].label}
                        </span>
                      )}
                      {isMe && !m.is_owner && <ConfirmAction action={leaveEvent.bind(null, event.id)} label="Leave" confirmLabel="Leave event" />}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="mt-6 grid gap-3 sm:grid-cols-3">
            {(["owner", "admin", "checkin_staff"] as const).map((r) => {
              const Icon = roleIcon[r];
              return (
                <div key={r} className="rounded-2xl bg-white p-4 ring-1 ring-slate-100">
                  <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <Icon size={15} className="text-brand-600" /> {ROLE_INFO[r].label}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-muted">{ROLE_INFO[r].can}</p>
                </div>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}
