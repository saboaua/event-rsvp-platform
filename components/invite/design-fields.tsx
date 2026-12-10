"use client";

import { useEffect, useState } from "react";
import { Check, Palette } from "lucide-react";
import { Field } from "@/components/ui";
import { COLOR_SWATCHES, COVER_LAYOUTS, DEFAULT_ACCENT, TITLE_FONTS, isFont, isLayout, readableAccent, type CoverLayout, type TitleFont } from "@/lib/events/design";
import type { EventFieldErrors, EventFormValues } from "@/lib/events/schema";
import { titleFontClass } from "@/lib/fonts";
import { CoverPicker, type CoverValue } from "./cover-picker";
import { InviteHero } from "./invite-hero";

type Props = {
  v: EventFormValues;
  fe: EventFieldErrors;
  resetKey: unknown;
  initialCover: CoverValue;
  initialPreviewUrl: string | null;
  siteHost: string;
  mode: "create" | "edit";
  /** Live values from the rest of the form, for the preview. */
  live: { title: string; venue: string; startsAt: string };
};

function LayoutIcon({ layout, active }: { layout: CoverLayout; active: boolean }) {
  const pic = active ? "bg-brand-500/70" : "bg-slate-300";
  const line = active ? "bg-brand-700" : "bg-slate-400";
  return (
    <span className="flex h-14 w-11 flex-col overflow-hidden rounded-md border border-slate-200 bg-white" aria-hidden>
      {layout === "overlay" && (
        <span className={`relative h-9 ${pic}`}>
          <span className="absolute bottom-1 left-1 h-1 w-6 rounded bg-white" />
        </span>
      )}
      {layout === "above" && (
        <>
          <span className={`h-6 ${pic}`} />
          <span className={`ml-1 mt-1 h-1 w-6 rounded ${line}`} />
        </>
      )}
      {layout === "image_only" && <span className={`h-11 ${pic}`} />}
      <span className="mx-1 mt-auto mb-1 h-1.5 rounded bg-slate-200" />
    </span>
  );
}

function formatPreviewDate(local: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return "";
  const [d, t] = local.split("T");
  const [y, m, day] = d.split("-").map(Number);
  const [hh, mm] = t.split(":").map(Number);
  const date = new Date(Date.UTC(y, m - 1, day, hh, mm));
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
}

export function DesignFields({ v, fe, resetKey, initialCover, initialPreviewUrl, siteHost, mode, live }: Props) {
  const [cover, setCover] = useState<CoverValue>(initialCover);
  const [layout, setLayout] = useState<CoverLayout>(isLayout(v.cover_layout) ? v.cover_layout : "overlay");
  const [font, setFont] = useState<TitleFont>(isFont(v.title_font) ? v.title_font : "modern");
  const [color, setColor] = useState(v.theme_color || "");
  const [pictureColor, setPictureColor] = useState<string | null>(null);
  const [showLocation, setShowLocation] = useState(v.preview_show_location);

  // After a failed save the form is reset: take back what was sent.
  useEffect(() => {
    if (isLayout(v.cover_layout)) setLayout(v.cover_layout);
    if (isFont(v.title_font)) setFont(v.title_font);
    setColor(v.theme_color || "");
    setShowLocation(v.preview_show_location);
  }, [v.cover_layout, v.title_font, v.theme_color, v.preview_show_location]);

  const accent = readableAccent(color || DEFAULT_ACCENT);
  const dateLine = formatPreviewDate(live.startsAt);
  const previewDescription = [dateLine, showLocation ? live.venue : ""].filter(Boolean).join(" · ");
  const title = live.title || "Your event";

  return (
    <section className="grid gap-8 border-b border-slate-100 py-8 md:grid-cols-[1fr_300px]">
      <div className="space-y-7">
        <div>
          <h2 className="font-semibold text-ink">Invitation design</h2>
          <p className="mt-1 text-sm leading-6 text-muted">Make the link you send look like your invitation.</p>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium text-ink">Picture</p>
          <CoverPicker
            initial={initialCover}
            resetKey={resetKey}
            onChange={setCover}
            onColor={(hex) => {
              setPictureColor(hex);
              setColor((c) => (c === "" || c === pictureColor ? hex : c));
            }}
          />
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-ink">Layout</legend>
          <input type="hidden" name="cover_layout" value={layout} />
          <div className="grid gap-2 sm:grid-cols-3">
            {COVER_LAYOUTS.map((l) => {
              const active = layout === l.value;
              return (
                <button
                  key={l.value}
                  type="button"
                  aria-pressed={active}
                  disabled={!cover}
                  onClick={() => setLayout(l.value)}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    active ? "border-brand-500 bg-blue-50/60 ring-2 ring-brand-100" : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <LayoutIcon layout={l.value} active={active} />
                  <span>
                    <span className="block text-sm font-semibold text-ink">{l.label}</span>
                    <span className="block text-xs leading-4 text-muted">{l.hint}</span>
                  </span>
                </button>
              );
            })}
          </div>
          {!cover && <p className="mt-1.5 text-xs text-muted">Add a picture to choose how it&apos;s shown.</p>}
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-ink">Color</legend>
          <input type="hidden" name="theme_color" value={color} />
          <div className="flex flex-wrap items-center gap-2.5">
            {pictureColor && (
              <button
                type="button"
                onClick={() => setColor(pictureColor)}
                aria-label="Color from your picture"
                aria-pressed={color === pictureColor}
                className={`relative flex h-10 items-center gap-1.5 rounded-full border px-2 pr-3 text-xs font-medium text-ink ${color === pictureColor ? "border-ink" : "border-slate-200"}`}
              >
                <span className="h-7 w-7 rounded-full" style={{ background: pictureColor }} />
                From picture
              </button>
            )}
            {COLOR_SWATCHES.map((c) => {
              const active = (color || DEFAULT_ACCENT) === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c === DEFAULT_ACCENT ? "" : c)}
                  aria-label={`Color ${c}`}
                  aria-pressed={active}
                  className={`flex h-10 w-10 items-center justify-center rounded-full ring-offset-2 transition ${active ? "ring-2 ring-ink" : "hover:scale-105"}`}
                  style={{ background: c }}
                >
                  {active && <Check size={16} className="text-white" />}
                </button>
              );
            })}
            <label className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-dashed border-slate-300 text-muted hover:border-slate-400" title="Choose any color">
              <Palette size={16} />
              <input
                type="color"
                value={color || DEFAULT_ACCENT}
                onChange={(e) => setColor(e.target.value.toLowerCase())}
                className="absolute inset-0 cursor-pointer opacity-0"
                aria-label="Choose any color"
              />
            </label>
          </div>
          {color && readableAccent(color) !== color && (
            <p className="mt-1.5 text-xs text-muted">We darkened it a little so white text on it stays easy to read.</p>
          )}
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-ink">Title font</legend>
          <input type="hidden" name="title_font" value={font} />
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {TITLE_FONTS.map((f) => {
              const active = font === f.value;
              return (
                <button
                  key={f.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFont(f.value)}
                  className={`flex min-h-16 flex-col items-center justify-center rounded-xl border px-2 py-2 transition ${
                    active ? "border-brand-500 bg-blue-50/60 ring-2 ring-brand-100" : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <span className={`text-xl text-ink ${titleFontClass(f.value)}`}>Party</span>
                  <span className="mt-0.5 text-[11px] text-muted">{f.label}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <Field
          label="Link name"
          htmlFor="slug"
          error={fe.slug}
          hint={
            mode === "create"
              ? "Optional. Leave empty and we'll make one from the event name."
              : "Changing it keeps the old link and printed QR codes working."
          }
        >
          <div className="flex items-stretch overflow-hidden rounded-xl border border-slate-200 shadow-sm focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100">
            <span className="hidden items-center whitespace-nowrap bg-slate-50 px-3 text-sm text-muted sm:flex">{siteHost}/e/</span>
            <input
              id="slug"
              name="slug"
              defaultValue={v.slug}
              placeholder="ana-luis-wedding"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={60}
              aria-invalid={!!fe.slug}
              className="min-h-11 w-full min-w-0 border-0 bg-white px-3 text-base text-ink outline-none placeholder:text-slate-400 sm:text-sm"
              onInput={(e) => {
                const el = e.currentTarget;
                const clean = el.value.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
                if (clean !== el.value) el.value = clean;
              }}
            />
          </div>
        </Field>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4">
          <input
            type="checkbox"
            name="preview_show_location"
            checked={showLocation}
            onChange={(e) => setShowLocation(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-brand-600"
          />
          <span>
            <span className="block text-sm font-medium text-ink">Show the place in link previews</span>
            <span className="block text-xs text-muted">
              Turn off for a home address you don&apos;t want visible in forwarded WhatsApp messages. Guests still see it on the invite.
            </span>
          </span>
        </label>
      </div>

      {/* Live preview */}
      <div className="md:sticky md:top-24 md:self-start">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted">Preview</p>
        <div className="mx-auto w-[260px] overflow-hidden rounded-[2rem] border-[8px] border-slate-900 bg-canvas shadow-soft">
          <div className="max-h-[440px] overflow-y-auto overscroll-contain bg-white">
            <InviteHero
              title={title}
              coverUrl={cover?.url}
              coverWidth={cover?.width}
              coverHeight={cover?.height}
              layout={layout}
              accent={accent}
              fontClass={titleFontClass(font)}
              compact
            >
              <span className="mt-3 inline-flex min-h-9 items-center rounded-full bg-white px-4 text-xs font-semibold text-ink shadow-sm" style={layout === "overlay" || !cover ? undefined : { background: accent, color: "#fff" }}>
                RSVP now
              </span>
            </InviteHero>
            <div className="space-y-1.5 px-5 py-4 text-[11px] text-muted">
              {dateLine && <p className="font-medium text-ink">{dateLine}</p>}
              {live.venue && <p>{live.venue}</p>}
              <span className="mt-2 flex min-h-8 items-center justify-center rounded-full text-[11px] font-semibold text-white" style={{ background: accent }}>
                Send my RSVP
              </span>
            </div>
          </div>
        </div>

        <p className="mb-2 mt-6 text-xs font-semibold uppercase tracking-[0.14em] text-muted">In WhatsApp</p>
        <div className="mx-auto w-[260px] rounded-2xl rounded-tr-sm bg-[#d9fdd3] p-1.5 shadow-sm">
          <div className="overflow-hidden rounded-xl bg-[#f0f2f5]">
            {cover ? (
              // eslint-disable-next-line @next/next/no-img-element -- local preview
              <img
                src={cover.url === initialCover?.url && initialPreviewUrl ? initialPreviewUrl : cover.url}
                alt=""
                className="aspect-[1200/630] w-full object-cover"
              />
            ) : (
              <div
                className="flex aspect-[1200/630] w-full items-end p-3 text-white"
                style={{ background: `linear-gradient(135deg, ${accent} 0%, color-mix(in srgb, ${accent} 70%, #000) 100%)` }}
              >
                <span className={`line-clamp-2 text-base leading-tight ${titleFontClass(font)}`}>{title}</span>
              </div>
            )}
            <div className="px-2.5 py-2">
              <p className="truncate text-[12px] font-semibold text-[#111b21]">{title}</p>
              {previewDescription && <p className="truncate text-[11px] text-[#667781]">{previewDescription}</p>}
              <p className="text-[10px] text-[#667781]">{siteHost}</p>
            </div>
          </div>
          <p className="px-1.5 pt-1 text-[12px] text-[#027eb5]">
            https://{siteHost}/e/…
          </p>
        </div>
      </div>
    </section>
  );
}
