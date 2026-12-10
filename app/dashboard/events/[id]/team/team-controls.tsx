"use client";

import { useActionState, useState } from "react";
import { UserPlus } from "lucide-react";
import { SubmitButton } from "@/components/submit-button";
import { Alert, Field, inputClass } from "@/components/ui";
import { ROLE_INFO } from "@/lib/team";
import type { AddMemberState } from "./actions";

export function AddMemberForm({ action }: { action: (s: AddMemberState, f: FormData) => Promise<AddMemberState> }) {
  const [state, formAction] = useActionState<AddMemberState, FormData>(action, {});
  const role = state.values?.role || "checkin_staff";

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.error && <Alert>{state.error}</Alert>}
      {state.message && <Alert tone="success">{state.message}</Alert>}
      <Field label="Their email" htmlFor="member_email" hint="The email they use to log in to Gather.">
        <input
          id="member_email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="off"
          placeholder="name@example.com"
          defaultValue={state.values?.email}
          className={inputClass}
        />
      </Field>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-ink">Role</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(["checkin_staff", "admin"] as const).map((r) => (
            <label
              key={r}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3.5 transition has-[:checked]:border-brand-500 has-[:checked]:bg-blue-50/60 has-[:checked]:ring-2 has-[:checked]:ring-brand-100"
            >
              <input type="radio" name="role" value={r} defaultChecked={role === r} className="mt-1 accent-brand-600" />
              <span>
                <span className="block text-sm font-semibold text-ink">{ROLE_INFO[r].label}</span>
                <span className="block text-xs text-muted">{ROLE_INFO[r].can}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <SubmitButton pendingText="Adding…" className="w-full sm:w-auto">
        <UserPlus size={16} /> Add to team
      </SubmitButton>
    </form>
  );
}

/** Saves as soon as a different role is picked. */
export function RoleSelect({ action, role, name }: { action: (f: FormData) => Promise<void>; role: string; name: string }) {
  return (
    <form action={action}>
      <select
        key={role}
        name="role"
        defaultValue={role}
        aria-label={`Role for ${name}`}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="min-h-10 rounded-full border border-slate-200 bg-white px-3 text-sm font-medium text-ink hover:border-slate-300 focus:border-brand-500 focus:outline-none"
      >
        <option value="admin">{ROLE_INFO.admin.label}</option>
        <option value="checkin_staff">{ROLE_INFO.checkin_staff.label}</option>
      </select>
    </form>
  );
}

/** Two taps to remove or leave, without a browser pop-up. */
export function ConfirmAction({
  action,
  label,
  confirmLabel,
  danger = true,
}: {
  action: () => Promise<void>;
  label: string;
  confirmLabel: string;
  danger?: boolean;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        className={`min-h-10 rounded-full px-3 text-sm font-medium transition ${danger ? "text-red-700 hover:bg-red-50" : "text-ink hover:bg-slate-100"}`}
      >
        {label}
      </button>
    );
  }
  return (
    <form action={action} className="flex items-center gap-1">
      <SubmitButton variant="danger" pendingText="…" className="min-h-10 px-3.5">
        {confirmLabel}
      </SubmitButton>
      <button type="button" onClick={() => setAsking(false)} className="min-h-10 rounded-full px-3 text-sm text-muted hover:bg-slate-100">
        Cancel
      </button>
    </form>
  );
}
