"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { Field, inputClass } from "@/components/ui";
import { LIMITS, LINK_KINDS, type EventLink, type LinkKind, type ScheduleItem } from "@/lib/events/details";

const small = "min-h-10 rounded-lg border border-slate-200 bg-white px-3 text-base text-ink outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100 sm:text-sm";

function parse<T>(json: string, fallback: T): T {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? (v as T) : fallback;
  } catch {
    return fallback;
  }
}

function move<T>(list: T[], i: number, dir: -1 | 1) {
  const j = i + dir;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

/** Dress code, program for the day, links (registry, playlist…), and "who's coming". */
export function DetailsFields({
  values,
  errors,
}: {
  values: { dress_code: string; schedule_json: string; links_json: string; show_guest_list: boolean };
  errors: { dress_code?: string; schedule_json?: string; links_json?: string };
}) {
  const [schedule, setSchedule] = useState<ScheduleItem[]>(() => parse(values.schedule_json, []));
  const [links, setLinks] = useState<EventLink[]>(() => parse(values.links_json, []));
  // After a failed save, take back what was sent.
  useEffect(() => setSchedule(parse(values.schedule_json, [])), [values.schedule_json]);
  useEffect(() => setLinks(parse(values.links_json, [])), [values.links_json]);

  const setItem = (i: number, patch: Partial<ScheduleItem>) => setSchedule((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const setLink = (i: number, patch: Partial<EventLink>) => setLinks((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  return (
    <div className="space-y-7">
      <input type="hidden" name="schedule_json" value={JSON.stringify(schedule)} />
      <input type="hidden" name="links_json" value={JSON.stringify(links)} />

      <Field label="Dress code" htmlFor="dress_code" error={errors.dress_code} hint="Optional, e.g. Summer white, Cocktail, Beach casual.">
        <input id="dress_code" name="dress_code" maxLength={LIMITS.dressCode} defaultValue={values.dress_code} className={inputClass} />
      </Field>

      <fieldset>
        <legend className="text-sm font-medium text-ink">Program</legend>
        <p className="mt-0.5 text-xs text-muted">Optional. What happens when, e.g. 7:00 PM Ceremony, 8:00 PM Dinner.</p>
        <ul className="mt-2 space-y-2">
          {schedule.map((item, i) => (
            <li key={i} className="flex items-center gap-2">
              <input
                value={item.time}
                onChange={(e) => setItem(i, { time: e.target.value })}
                placeholder="7:00 PM"
                maxLength={20}
                aria-label={`Time ${i + 1}`}
                className={`${small} w-24 shrink-0 sm:w-28`}
              />
              <input
                value={item.title}
                onChange={(e) => setItem(i, { title: e.target.value })}
                placeholder="Ceremony"
                maxLength={80}
                aria-label={`What happens ${i + 1}`}
                className={`${small} min-w-0 flex-1`}
              />
              <div className="flex shrink-0">
                <button type="button" onClick={() => setSchedule((s) => move(s, i, -1))} disabled={i === 0} aria-label="Move up" className="flex h-10 w-8 items-center justify-center text-muted disabled:opacity-30">
                  <ArrowUp size={15} />
                </button>
                <button type="button" onClick={() => setSchedule((s) => move(s, i, 1))} disabled={i === schedule.length - 1} aria-label="Move down" className="flex h-10 w-8 items-center justify-center text-muted disabled:opacity-30">
                  <ArrowDown size={15} />
                </button>
                <button type="button" onClick={() => setSchedule((s) => s.filter((_, j) => j !== i))} aria-label={`Remove program item ${i + 1}`} className="flex h-10 w-9 items-center justify-center rounded-full text-muted hover:bg-slate-100">
                  <X size={16} />
                </button>
              </div>
            </li>
          ))}
        </ul>
        {schedule.length < LIMITS.schedule && (
          <button type="button" onClick={() => setSchedule((s) => [...s, { time: "", title: "" }])} className="mt-2 inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-brand-600 hover:bg-blue-50">
            <Plus size={15} /> Add to program
          </button>
        )}
        {errors.schedule_json && <p className="mt-1.5 text-xs font-medium text-red-600">{errors.schedule_json}</p>}
      </fieldset>

      <fieldset>
        <legend className="text-sm font-medium text-ink">Links</legend>
        <p className="mt-0.5 text-xs text-muted">Optional. A gift registry, a playlist, your own website…</p>
        <ul className="mt-2 space-y-2">
          {links.map((link, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-100 p-2 sm:flex-nowrap sm:border-0 sm:p-0">
              <select
                value={link.kind}
                onChange={(e) => setLink(i, { kind: e.target.value as LinkKind })}
                aria-label={`Link type ${i + 1}`}
                className={`${small} w-36 shrink-0`}
              >
                {LINK_KINDS.map((k) => (
                  <option key={k.value} value={k.value}>
                    {k.label}
                  </option>
                ))}
              </select>
              <input
                value={link.url}
                onChange={(e) => setLink(i, { url: e.target.value })}
                placeholder="https://…"
                inputMode="url"
                autoCapitalize="none"
                aria-label={`Web address ${i + 1}`}
                className={`${small} min-w-0 flex-1 basis-40`}
              />
              <input
                value={link.label}
                onChange={(e) => setLink(i, { label: e.target.value })}
                placeholder="Button text (optional)"
                maxLength={40}
                aria-label={`Button text ${i + 1}`}
                className={`${small} min-w-0 flex-1 basis-40`}
              />
              <button type="button" onClick={() => setLinks((s) => s.filter((_, j) => j !== i))} aria-label={`Remove link ${i + 1}`} className="flex h-10 w-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-slate-100">
                <X size={16} />
              </button>
            </li>
          ))}
        </ul>
        {links.length < LIMITS.links && (
          <button type="button" onClick={() => setLinks((s) => [...s, { kind: s.length ? "other" : "registry", label: "", url: "" }])} className="mt-2 inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-brand-600 hover:bg-blue-50">
            <Plus size={15} /> Add a link
          </button>
        )}
        {errors.links_json && <p className="mt-1.5 text-xs font-medium text-red-600">{errors.links_json}</p>}
      </fieldset>

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4">
        <input type="checkbox" name="show_guest_list" defaultChecked={values.show_guest_list} className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-brand-600" />
        <span>
          <span className="block text-sm font-medium text-ink">Show who&apos;s coming on the invite</span>
          <span className="block text-xs text-muted">Guests see first names and last initials of everyone who said yes, like &ldquo;Maria C.&rdquo;. Off by default.</span>
        </span>
      </label>
    </div>
  );
}
