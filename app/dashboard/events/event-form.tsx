"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { Alert, Field, inputClass } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { DesignFields } from "@/components/invite/design-fields";
import type { CoverValue } from "@/components/invite/cover-picker";
import { DetailsFields } from "@/components/invite/details-fields";
import { GalleryPicker } from "@/components/invite/gallery-picker";
import { QuestionsBuilder } from "@/components/invite/questions-builder";
import type { GalleryPhoto } from "@/lib/events/details";
import {
  EVENT_CATEGORIES,
  MAX_PLUS_ONES_LIMIT,
  type EventFormState,
  type EventFormValues,
} from "@/lib/events/schema";

type Props = {
  mode: "create" | "edit";
  action: (state: EventFormState, formData: FormData) => Promise<EventFormState>;
  initial: EventFormValues;
  timeZones: string[];
  cancelHref: string;
  /** The event's current picture (edit), as shown on the invite. */
  initialCover?: CoverValue;
  initialPreviewUrl?: string | null;
  initialGallery?: (GalleryPhoto & { url: string })[];
  /** Guests have already replied (shows a note in the questions builder). */
  hasReplies?: boolean;
  siteHost: string;
};

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-6 border-b border-slate-100 py-8 first:pt-0 last:border-0 md:grid-cols-[220px_1fr]">
      <div>
        <h2 className="font-semibold text-ink">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-muted">{description}</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export function EventForm({
  mode,
  action,
  initial,
  timeZones,
  cancelHref,
  initialCover = null,
  initialPreviewUrl = null,
  initialGallery = [],
  hasReplies = false,
  siteHost,
}: Props) {
  const [state, formAction] = useActionState<EventFormState, FormData>(action, {});
  const v = state.values ?? initial;
  const fe = state.fieldErrors ?? {};

  // Live values for the invitation preview.
  const [live, setLive] = useState({ title: v.title, venue: v.venue_name, startsAt: v.starts_at });
  useEffect(() => setLive({ title: v.title, venue: v.venue_name, startsAt: v.starts_at }), [v.title, v.venue_name, v.starts_at]);

  // Inputs stay uncontrolled so React's post-submit form reset restores what the user typed.
  // <select>s are keyed by their value: React only applies a select's defaultValue on mount,
  // so without the remount the reset would jump back to the first option.
  const [detectedTz, setDetectedTz] = useState("");
  const [allowPlusOnes, setAllowPlusOnes] = useState(v.allow_plus_ones);
  useEffect(() => setAllowPlusOnes(v.allow_plus_ones), [v.allow_plus_ones]);

  // New events default to the organizer's own time zone.
  useEffect(() => {
    const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    setDetectedTz(timeZones.includes(browserTz) ? browserTz : "UTC");
  }, [timeZones]);

  const timeZone = v.timezone || detectedTz;
  const zones = timeZone && !timeZones.includes(timeZone) ? [timeZone, ...timeZones] : timeZones;

  return (
    <form
      action={formAction}
      noValidate
      onInput={(e) => {
        const t = e.target as HTMLInputElement;
        if (t.name === "title") setLive((l) => ({ ...l, title: t.value }));
        else if (t.name === "venue_name") setLive((l) => ({ ...l, venue: t.value }));
        else if (t.name === "starts_at") setLive((l) => ({ ...l, startsAt: t.value }));
      }}
    >
      {state.error && (
        <div className="mb-6">
          <Alert>{state.error}</Alert>
        </div>
      )}

      <Section title="Basics" description="What guests see first on your event page.">
        <Field label="Event name" htmlFor="title" error={fe.title} className="sm:col-span-2">
          <input
            id="title"
            name="title"
            required
            maxLength={120}
            placeholder="e.g. Maria's 30th Birthday"
            defaultValue={v.title}
            aria-invalid={!!fe.title}
            className={inputClass}
          />
        </Field>
        <Field label="Category" htmlFor="category" error={fe.category}>
          <select key={v.category} id="category" name="category" defaultValue={v.category} aria-invalid={!!fe.category} className={inputClass}>
            <option value="">Choose a category</option>
            {EVENT_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </Field>
        <div className="hidden sm:block" />
        <Field label="Description" htmlFor="description" error={fe.description} hint="Optional. Dress code, parking, what to bring…" className="sm:col-span-2">
          <textarea
            id="description"
            name="description"
            rows={4}
            maxLength={5000}
            defaultValue={v.description}
            aria-invalid={!!fe.description}
            className={inputClass}
          />
        </Field>
      </Section>

      <DesignFields
        v={v}
        fe={fe}
        resetKey={state}
        initialCover={initialCover}
        initialPreviewUrl={initialPreviewUrl}
        siteHost={siteHost}
        mode={mode}
        live={live}
      />

      <section className="grid gap-6 border-b border-slate-100 py-8 md:grid-cols-[220px_1fr]">
        <div>
          <h2 className="font-semibold text-ink">Details for guests</h2>
          <p className="mt-1 text-sm leading-6 text-muted">Extra things guests like to know. Everything here is optional.</p>
        </div>
        <div className="space-y-7">
          <DetailsFields
            values={{ dress_code: v.dress_code, schedule_json: v.schedule_json, links_json: v.links_json, show_guest_list: v.show_guest_list }}
            errors={{ dress_code: fe.dress_code, schedule_json: fe.schedule_json, links_json: fe.links_json }}
          />
          <GalleryPicker existing={initialGallery} resetKey={state} />
        </div>
      </section>

      <Section title="Date & time" description="Times are in the event's time zone, so guests anywhere see the right time.">
        <Field label="Starts" htmlFor="starts_at" error={fe.starts_at}>
          <input
            id="starts_at"
            name="starts_at"
            type="datetime-local"
            required
            defaultValue={v.starts_at}
            aria-invalid={!!fe.starts_at}
            className={inputClass}
          />
        </Field>
        <Field label="Ends" htmlFor="ends_at" error={fe.ends_at} hint="Optional.">
          <input
            id="ends_at"
            name="ends_at"
            type="datetime-local"
            defaultValue={v.ends_at}
            aria-invalid={!!fe.ends_at}
            className={inputClass}
          />
        </Field>
        <Field label="Time zone" htmlFor="timezone" error={fe.timezone}>
          <select
            key={timeZone}
            id="timezone"
            name="timezone"
            defaultValue={timeZone}
            aria-invalid={!!fe.timezone}
            className={inputClass}
          >
            {!timeZone && <option value="">Detecting…</option>}
            {zones.map((z) => (
              <option key={z} value={z}>
                {z.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </Field>
        <Field label="RSVP deadline" htmlFor="rsvp_deadline" error={fe.rsvp_deadline} hint="Optional. Guests can't respond after this.">
          <input
            id="rsvp_deadline"
            name="rsvp_deadline"
            type="datetime-local"
            defaultValue={v.rsvp_deadline}
            aria-invalid={!!fe.rsvp_deadline}
            className={inputClass}
          />
        </Field>
      </Section>

      <Section title="Location" description="Where your guests should go.">
        <Field label="Venue name" htmlFor="venue_name" error={fe.venue_name}>
          <input
            id="venue_name"
            name="venue_name"
            maxLength={200}
            placeholder="e.g. Renaissance Ballroom"
            defaultValue={v.venue_name}
            aria-invalid={!!fe.venue_name}
            className={inputClass}
          />
        </Field>
        <Field label="Address" htmlFor="venue_address" error={fe.venue_address}>
          <input
            id="venue_address"
            name="venue_address"
            maxLength={500}
            placeholder="Street, city"
            defaultValue={v.venue_address}
            aria-invalid={!!fe.venue_address}
            className={inputClass}
          />
        </Field>
      </Section>

      <Section title="Guests" description="Control how many people can come and what guests can do.">
        <Field label="Capacity" htmlFor="capacity" error={fe.capacity} hint="Total people, including plus-ones. Leave empty for no limit.">
          <input
            id="capacity"
            name="capacity"
            type="number"
            inputMode="numeric"
            min={1}
            max={100000}
            defaultValue={v.capacity}
            aria-invalid={!!fe.capacity}
            className={inputClass}
          />
        </Field>
        <div className="hidden sm:block" />

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 sm:col-span-2">
          <input
            type="checkbox"
            name="allow_plus_ones"
            defaultChecked={v.allow_plus_ones}
            onChange={(e) => setAllowPlusOnes(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-brand-600"
          />
          <span>
            <span className="block text-sm font-medium text-ink">Allow plus-ones</span>
            <span className="block text-xs text-muted">Guests can add named companions, each with their own ticket.</span>
          </span>
        </label>

        {allowPlusOnes && (
          <Field label="Max plus-ones per guest" htmlFor="max_plus_ones" error={fe.max_plus_ones}>
            <input
              id="max_plus_ones"
              name="max_plus_ones"
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_PLUS_ONES_LIMIT}
              defaultValue={v.max_plus_ones || "1"}
              aria-invalid={!!fe.max_plus_ones}
              className={inputClass}
            />
          </Field>
        )}

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 sm:col-span-2">
          <input
            type="checkbox"
            name="allow_guest_edits"
            defaultChecked={v.allow_guest_edits}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-brand-600"
          />
          <span>
            <span className="block text-sm font-medium text-ink">Let guests change their RSVP</span>
            <span className="block text-xs text-muted">Guests get a private link to update their response before the deadline.</span>
          </span>
        </label>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 sm:col-span-2">
          <input
            type="checkbox"
            name="require_ticket"
            defaultChecked={v.require_ticket}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-brand-600"
          />
          <span>
            <span className="block text-sm font-medium text-ink">Check guests in with a QR ticket at the door</span>
            <span className="block text-xs text-muted">
              Each guest and plus-one gets their own QR ticket to show on arrival. Leave off for a simple confirmation number.
            </span>
          </span>
        </label>
      </Section>

      <section className="grid gap-6 border-b border-slate-100 py-8 md:grid-cols-[220px_1fr]">
        <div>
          <h2 className="font-semibold text-ink">RSVP questions</h2>
          <p className="mt-1 text-sm leading-6 text-muted">Meal choices, allergies, song requests… whatever you need to plan.</p>
        </div>
        <QuestionsBuilder json={v.questions_json} error={fe.questions_json} hasReplies={hasReplies} />
      </section>

      <div className="sticky bottom-0 -mx-5 mt-2 flex flex-col-reverse gap-3 border-t border-slate-100 bg-white/95 px-5 pb-[calc(1rem+var(--safe-bottom))] pt-4 backdrop-blur sm:mx-0 sm:flex-row sm:items-center sm:justify-end sm:rounded-b-2xl sm:px-0 sm:pb-4">
        <Link href={cancelHref} className="text-center text-sm font-semibold text-muted hover:text-ink sm:mr-auto">
          Cancel
        </Link>
        {mode === "create" ? (
          <>
            <SubmitButton name="intent" value="draft" variant="secondary" pendingText="Saving…">
              Save as draft
            </SubmitButton>
            <SubmitButton name="intent" value="publish" pendingText="Publishing…">
              Create & publish
            </SubmitButton>
          </>
        ) : (
          <SubmitButton pendingText="Saving…">Save changes</SubmitButton>
        )}
      </div>
    </form>
  );
}
