"use client";

import { useActionState, useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { PartyFields } from "@/components/rsvp/party-fields";
import { SubmitButton } from "@/components/submit-button";
import { Alert } from "@/components/ui";
import type { PartyMember, RsvpFormState } from "@/lib/rsvp/types";

type Props = {
  action: (state: RsvpFormState, formData: FormData) => Promise<RsvpFormState>;
  currentStatus: string;
  currentParty: PartyMember[];
  allowPlusOnes: boolean;
  maxGuests: number;
};

export function EditRsvpForm({ action, currentStatus, currentParty, allowPlusOnes, maxGuests }: Props) {
  const [state, formAction] = useActionState<RsvpFormState, FormData>(action, {});
  const v = state.values ?? { status: currentStatus, guests: currentParty };
  const [status, setStatus] = useState(v.status ?? currentStatus);
  useEffect(() => setStatus(v.status ?? currentStatus), [v.status, currentStatus]);

  const choice = (value: "accepted" | "declined", label: string, Icon: typeof Check, tone: string) => (
    <label
      className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand-100 ${
        status === value ? tone : "border-slate-200 bg-white text-ink hover:border-slate-300"
      }`}
    >
      <input type="radio" name="status" value={value} defaultChecked={v.status === value} onChange={() => setStatus(value)} className="sr-only" />
      <Icon size={17} /> {label}
    </label>
  );

  return (
    <form action={formAction} noValidate className="space-y-5">
      {state.error && <Alert>{state.error}</Alert>}
      <fieldset>
        <legend className="sr-only">Your answer</legend>
        <div className="grid grid-cols-2 gap-3">
          {choice("accepted", "I'm going", Check, "border-emerald-300 bg-emerald-50 text-emerald-800")}
          {choice("declined", "Can't go", X, "border-slate-300 bg-slate-100 text-ink")}
        </div>
        {state.fieldErrors?.status && <p className="mt-1.5 text-xs font-medium text-red-600">{state.fieldErrors.status}</p>}
      </fieldset>

      {allowPlusOnes && maxGuests > 0 && status === "accepted" && (
        <PartyFields key={JSON.stringify(v.guests ?? [])} max={maxGuests} initial={v.guests ?? []} error={state.fieldErrors?.guests} />
      )}

      <SubmitButton pendingText="Saving…" className="w-full">
        Save changes
      </SubmitButton>
    </form>
  );
}
