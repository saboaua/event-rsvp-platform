"use client";

import { useActionState, useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { PartyFields } from "@/components/rsvp/party-fields";
import { SubmitButton } from "@/components/submit-button";
import { Alert } from "@/components/ui";
import type { PartyMember, RsvpFormState } from "@/lib/rsvp/types";
import type { Answers, RsvpQuestion } from "@/lib/events/details";
import { QuestionInput } from "@/components/rsvp/question-input";

type Props = {
  action: (state: RsvpFormState, formData: FormData) => Promise<RsvpFormState>;
  currentStatus: string;
  currentParty: PartyMember[];
  allowPlusOnes: boolean;
  maxGuests: number;
  questions?: RsvpQuestion[];
  currentAnswers?: Answers;
};

export function EditRsvpForm({ action, currentStatus, currentParty, allowPlusOnes, maxGuests, questions = [], currentAnswers = {} }: Props) {
  const [state, formAction] = useActionState<RsvpFormState, FormData>(action, {});
  const v = state.values ?? { status: currentStatus, guests: currentParty, answers: currentAnswers };
  const answerErrors = state.answerErrors ?? {};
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

      {status === "accepted" && questions.length > 0 && (
        <div className="space-y-4 rounded-2xl bg-canvas p-4">
          {questions.map((q) => (
            <QuestionInput key={q.id} q={q} name={`q_${q.id}`} value={v.answers?.[q.id]} error={answerErrors[`q_${q.id}`]} />
          ))}
        </div>
      )}

      {allowPlusOnes && maxGuests > 0 && status === "accepted" && (
        <PartyFields
          key={JSON.stringify(v.guests ?? [])}
          max={maxGuests}
          initial={v.guests ?? []}
          error={state.fieldErrors?.guests}
          questions={questions.filter((q) => q.per_person)}
          answerErrors={answerErrors}
        />
      )}

      <SubmitButton pendingText="Saving…" className="w-full">
        Save changes
      </SubmitButton>
    </form>
  );
}
