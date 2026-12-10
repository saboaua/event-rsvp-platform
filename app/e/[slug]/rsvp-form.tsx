"use client";

import { useActionState, useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { PartyFields } from "@/components/rsvp/party-fields";
import { SubmitButton } from "@/components/submit-button";
import { Alert, Field, inputClass } from "@/components/ui";
import type { RsvpFormState } from "@/lib/rsvp/types";
import type { RsvpQuestion } from "@/lib/events/details";
import { QuestionInput } from "@/components/rsvp/question-input";

type Props = {
  action: (state: RsvpFormState, formData: FormData) => Promise<RsvpFormState>;
  allowPlusOnes: boolean;
  maxPlusOnes: number;
  spotsLeft: number | null;
  requireTicket: boolean;
  questions?: RsvpQuestion[];
};

export function RsvpForm({ action, allowPlusOnes, maxPlusOnes, spotsLeft, requireTicket, questions = [] }: Props) {
  const [state, formAction] = useActionState<RsvpFormState, FormData>(action, {});
  const v = state.values ?? {};
  // Hide a field's error as soon as the guest edits that field.
  const [edited, setEdited] = useState<Set<string>>(new Set());
  useEffect(() => setEdited(new Set()), [state]);
  const fe = Object.fromEntries(
    Object.entries(state.fieldErrors ?? {}).filter(([k]) => !edited.has(k) && !(k === "guests" && [...edited].some((n) => n.startsWith("guest_"))))
  ) as NonNullable<RsvpFormState["fieldErrors"]>;
  const answerErrors = Object.fromEntries(Object.entries(state.answerErrors ?? {}).filter(([k]) => !edited.has(k)));
  const full = spotsLeft === 0;
  const [status, setStatus] = useState(v.status ?? "");
  useEffect(() => setStatus(v.status ?? ""), [v.status]);

  // With a capacity, never offer more plus-ones than there is room for.
  const maxGuests = Math.max(0, Math.min(maxPlusOnes, spotsLeft === null ? maxPlusOnes : spotsLeft - 1));

  const choice = (value: "accepted" | "declined", label: string, Icon: typeof Check, tone: string, disabled = false) => (
    <label
      className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand-100 ${
        status === value ? tone : "border-slate-200 bg-white text-ink hover:border-slate-300"
      } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
    >
      <input
        type="radio"
        name="status"
        value={value}
        defaultChecked={v.status === value}
        disabled={disabled}
        onChange={() => setStatus(value)}
        className="sr-only"
      />
      <Icon size={17} /> {label}
    </label>
  );

  return (
    <form
      action={formAction}
      noValidate
      className="space-y-5"
      onInput={(e) => {
        const name = (e.target as HTMLInputElement).name;
        if (name && !edited.has(name)) setEdited((prev) => new Set(prev).add(name));
      }}
    >
      <div>
        <h2 className="text-lg font-semibold text-ink">Will you be there?</h2>
        {full ? (
          <p className="mt-1 text-sm text-muted">This event is full, but you can still let the host know you can&apos;t make it.</p>
        ) : spotsLeft !== null && spotsLeft <= 10 ? (
          <p className="mt-1 text-sm font-medium text-amber-700">
            Only {spotsLeft} {spotsLeft === 1 ? "spot" : "spots"} left
          </p>
        ) : null}
      </div>

      {state.error && <Alert>{state.error}</Alert>}

      <fieldset>
        <legend className="sr-only">Your answer</legend>
        <div className="grid grid-cols-2 gap-3">
          {choice("accepted", "I'm going", Check, "border-emerald-300 bg-emerald-50 text-emerald-800", full)}
          {choice("declined", "Can't go", X, "border-slate-300 bg-slate-100 text-ink")}
        </div>
        {fe.status && <p className="mt-1.5 text-xs font-medium text-red-600">{fe.status}</p>}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name" htmlFor="first_name" error={fe.first_name}>
          <input id="first_name" name="first_name" autoComplete="given-name" defaultValue={v.first_name} aria-invalid={!!fe.first_name} className={inputClass} />
        </Field>
        <Field label="Last name" htmlFor="last_name" error={fe.last_name}>
          <input id="last_name" name="last_name" autoComplete="family-name" defaultValue={v.last_name} aria-invalid={!!fe.last_name} className={inputClass} />
        </Field>
        <Field label="Email" htmlFor="email" error={fe.email} hint="We'll send your confirmation here." className="sm:col-span-2">
          <input id="email" name="email" type="email" inputMode="email" autoComplete="email" defaultValue={v.email} aria-invalid={!!fe.email} className={inputClass} />
        </Field>
        <Field label="Phone" htmlFor="phone" error={fe.phone} hint="Optional. Only the host sees it." className="sm:col-span-2">
          <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={v.phone} aria-invalid={!!fe.phone} className={inputClass} />
        </Field>
      </div>

      {status === "accepted" && questions.length > 0 && (
        <div className="space-y-4 rounded-2xl bg-canvas p-4">
          {questions.map((q) => (
            <QuestionInput key={q.id} q={q} name={`q_${q.id}`} value={v.answers?.[q.id]} error={answerErrors[`q_${q.id}`]} />
          ))}
        </div>
      )}

      {allowPlusOnes && maxGuests > 0 && status === "accepted" && (
        // Remount with what was sent back, so a failed submit keeps the names typed in.
        <PartyFields
          key={JSON.stringify(v.guests ?? [])}
          max={maxGuests}
          initial={v.guests ?? []}
          error={fe.guests}
          questions={questions.filter((q) => q.per_person)}
          answerErrors={answerErrors}
        />
      )}

      {/* Spam trap: hidden from people, filled in by bots. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <SubmitButton pendingText="Sending…" className="w-full">
        Send my RSVP
      </SubmitButton>
      <p className="text-center text-xs text-muted">
        {requireTicket
          ? "If you're going, you'll get a personal QR ticket to show at the door."
          : "You'll get a confirmation number and an email."}{" "}
        Your details are shared only with the host.
      </p>
    </form>
  );
}
