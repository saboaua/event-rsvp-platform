"use client";

import { inputClass } from "@/components/ui";
import type { RsvpQuestion } from "@/lib/events/details";

/** One RSVP question as a form control. Choices and yes/no are big tappable pills (radio buttons). */
export function QuestionInput({
  q,
  name,
  value,
  error,
  compact = false,
}: {
  q: RsvpQuestion;
  name: string;
  value?: string;
  error?: string;
  compact?: boolean;
}) {
  const label = (
    <span className={`block font-medium text-ink ${compact ? "text-xs" : "text-sm"}`}>
      {q.label}
      {q.required ? <span className="text-red-600"> *</span> : <span className="font-normal text-muted"> (optional)</span>}
    </span>
  );
  const pill =
    "flex min-h-10 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white px-3.5 text-sm font-medium text-ink transition has-[:checked]:border-brand-600 has-[:checked]:bg-brand-600 has-[:checked]:text-white has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand-100";

  if (q.type === "text") {
    return (
      <label className="block">
        {label}
        <input name={name} defaultValue={value} maxLength={500} aria-invalid={!!error} className={`${inputClass} mt-1.5`} />
        {error && <span className="mt-1 block text-xs font-medium text-red-600">{error}</span>}
      </label>
    );
  }

  const options = q.type === "yesno" ? [{ v: "yes", l: "Yes" }, { v: "no", l: "No" }] : q.options.map((o) => ({ v: o, l: o }));
  return (
    <fieldset>
      <legend>{label}</legend>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.v} className={pill}>
            <input type="radio" name={name} value={o.v} defaultChecked={value === o.v} className="sr-only" />
            {o.l}
          </label>
        ))}
      </div>
      {error && <span className="mt-1 block text-xs font-medium text-red-600">{error}</span>}
    </fieldset>
  );
}
