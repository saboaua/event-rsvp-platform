"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { LIMITS, QUESTION_TYPES, newQuestionId, type QuestionType, type RsvpQuestion } from "@/lib/events/details";

const small = "min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-base text-ink outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100 sm:text-sm";

const STARTERS: Omit<RsvpQuestion, "id">[] = [
  { label: "Meal choice", type: "choice", options: ["Chicken", "Fish", "Vegetarian"], required: true, per_person: true },
  { label: "Any allergies or diet needs?", type: "text", options: [], required: false, per_person: true },
  { label: "Song request", type: "text", options: [], required: false, per_person: false },
  { label: "Will you use the shuttle bus?", type: "yesno", options: [], required: false, per_person: false },
];

function parse(json: string): RsvpQuestion[] {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** The host's own RSVP questions. Sent with the event form as JSON; checked again on the server and in the database. */
export function QuestionsBuilder({ json, error, hasReplies }: { json: string; error?: string; hasReplies: boolean }) {
  const [qs, setQs] = useState<RsvpQuestion[]>(() => parse(json));
  // Options are edited as text (one per line) so typing a new line doesn't get lost.
  const [optionText, setOptionText] = useState<Record<string, string>>(() =>
    Object.fromEntries(parse(json).map((q) => [q.id, q.options.join("\n")]))
  );
  useEffect(() => {
    const p = parse(json);
    setQs(p);
    setOptionText(Object.fromEntries(p.map((q) => [q.id, q.options.join("\n")])));
  }, [json]);

  const update = (id: string, patch: Partial<RsvpQuestion>) => setQs((list) => list.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  const add = (q: Omit<RsvpQuestion, "id">) => {
    const id = newQuestionId();
    setQs((list) => [...list, { ...q, id }]);
    setOptionText((t) => ({ ...t, [id]: q.options.join("\n") }));
  };
  const move = (i: number, dir: -1 | 1) =>
    setQs((list) => {
      const j = i + dir;
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const unused = STARTERS.filter((s) => !qs.some((q) => q.label === s.label));

  return (
    <div>
      <input type="hidden" name="questions_json" value={JSON.stringify(qs)} />
      <p className="text-sm font-medium text-ink">Questions for guests</p>
      <p className="mt-0.5 text-xs text-muted">Optional. Asked in the RSVP form when someone says yes. Answers show on your guest list.</p>
      {hasReplies && qs.length > 0 && (
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Guests who already replied aren&apos;t asked again, unless they change their RSVP.
        </p>
      )}

      <ol className="mt-3 space-y-3">
        {qs.map((q, i) => (
          <li key={q.id} className="rounded-2xl border border-slate-200 p-4">
            <div className="flex items-start gap-2">
              <span className="mt-2.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-muted">{i + 1}</span>
              <div className="min-w-0 flex-1 space-y-3">
                <input
                  value={q.label}
                  onChange={(e) => update(q.id, { label: e.target.value })}
                  placeholder="Your question"
                  maxLength={120}
                  aria-label={`Question ${i + 1}`}
                  className={`${small} font-medium`}
                />
                <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={`Answer type for question ${i + 1}`}>
                  {QUESTION_TYPES.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      role="radio"
                      aria-checked={q.type === t.value}
                      onClick={() => update(q.id, { type: t.value as QuestionType })}
                      className={`min-h-9 rounded-full px-3 text-xs font-semibold transition ${q.type === t.value ? "bg-ink text-white" : "bg-slate-100 text-ink hover:bg-slate-200"}`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                {q.type === "choice" && (
                  <label className="block">
                    <span className="text-xs text-muted">Choices, one per line</span>
                    <textarea
                      value={optionText[q.id] ?? ""}
                      onChange={(e) => {
                        const text = e.target.value;
                        setOptionText((t) => ({ ...t, [q.id]: text }));
                        update(q.id, { options: text.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, LIMITS.options) });
                      }}
                      rows={3}
                      placeholder={"Chicken\nFish\nVegetarian"}
                      className={`${small} mt-1 py-2`}
                    />
                  </label>
                )}
                <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink">
                  <label className="flex min-h-9 cursor-pointer items-center gap-2">
                    <input type="checkbox" checked={q.required} onChange={(e) => update(q.id, { required: e.target.checked })} className="h-4 w-4 accent-brand-600" />
                    Required
                  </label>
                  <label className="flex min-h-9 cursor-pointer items-center gap-2">
                    <input type="checkbox" checked={q.per_person} onChange={(e) => update(q.id, { per_person: e.target.checked })} className="h-4 w-4 accent-brand-600" />
                    Ask every guest, plus-ones too
                  </label>
                </div>
              </div>
              <div className="flex shrink-0 flex-col">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" className="flex h-9 w-9 items-center justify-center text-muted disabled:opacity-30">
                  <ArrowUp size={15} />
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === qs.length - 1} aria-label="Move down" className="flex h-9 w-9 items-center justify-center text-muted disabled:opacity-30">
                  <ArrowDown size={15} />
                </button>
                <button type="button" onClick={() => setQs((list) => list.filter((x) => x.id !== q.id))} aria-label={`Delete question ${i + 1}`} className="flex h-9 w-9 items-center justify-center rounded-full text-red-600 hover:bg-red-50">
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ol>

      {qs.length < LIMITS.questions && (
        <div className="mt-3 flex flex-wrap gap-2">
          {unused.map((s) => (
            <button key={s.label} type="button" onClick={() => add(s)} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-slate-200 px-3.5 text-sm font-medium text-ink hover:border-slate-300">
              <Plus size={14} /> {s.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => add({ label: "", type: "text", options: [], required: false, per_person: false })}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold text-brand-600 hover:bg-blue-50"
          >
            <Plus size={14} /> Your own question
          </button>
        </div>
      )}
      {error && <p className="mt-2 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}
