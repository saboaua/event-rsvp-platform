"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { colorFromPixels } from "@/lib/events/design";

/*
 * Picks the invitation picture and shrinks it on the device before upload:
 * - cover: longest side 1600 px, WebP (JPEG where the browser can't make WebP), ≤ ~900 KB
 * - link preview: 1200 × 630 JPEG ≤ 280 KB (the size WhatsApp, iMessage and Facebook use)
 * Re-drawing on a canvas also drops hidden photo data such as GPS location.
 * The files ride along with the event form in hidden file inputs, so nothing is uploaded until Save.
 */

const COVER_MAX = 1600;
const COVER_MAX_BYTES = 900 * 1024;
const OG_W = 1200;
const OG_H = 630;
const OG_MAX_BYTES = 280 * 1024;
const INPUT_MAX_BYTES = 30 * 1024 * 1024;

export type CoverValue = { url: string; width: number; height: number } | null;

type Processed = { cover: File; og: File; width: number; height: number; url: string; originalBytes: number };

async function decode(file: File): Promise<{ img: CanvasImageSource; width: number; height: number }> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    return { img: bmp, width: bmp.width, height: bmp.height };
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const el = new Image();
      el.src = url;
      await el.decode();
      return { img: el, width: el.naturalWidth, height: el.naturalHeight };
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Smallest good-looking file under maxBytes: WebP if the browser can write it, else JPEG. */
async function encode(canvas: HTMLCanvasElement, preferWebp: boolean, maxBytes: number) {
  let type = preferWebp ? "image/webp" : "image/jpeg";
  let last: Blob | null = null;
  for (const q of [0.86, 0.8, 0.72, 0.64, 0.56, 0.48]) {
    let blob = await toBlob(canvas, type, q);
    if (blob && blob.type !== type) {
      type = "image/jpeg"; // e.g. older Safari returns PNG for WebP
      blob = await toBlob(canvas, type, q);
    }
    if (!blob) break;
    last = blob;
    if (blob.size <= maxBytes) return blob;
  }
  if (!last) throw new Error("encode failed");
  return last;
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  return { c, ctx };
}

async function processFile(file: File): Promise<Processed & { color: string | null }> {
  const { img, width, height } = await decode(file);
  const scale = Math.min(1, COVER_MAX / Math.max(width, height));
  const w = Math.round(width * scale);
  const h = Math.round(height * scale);

  // Cover
  const cov = canvas(w, h);
  cov.ctx.drawImage(img, 0, 0, w, h);
  const coverBlob = await encode(cov.c, true, COVER_MAX_BYTES);

  // Link preview, 1200×630. A wide photo is simply cropped; a tall or square invitation is shown whole
  // on a blurred, darkened copy of itself so no text on the card gets cut off.
  const og = canvas(OG_W, OG_H);
  const ratio = w / h;
  const coverFit = (iw: number, ih: number, bw: number, bh: number) => {
    const s = Math.max(bw / iw, bh / ih);
    return { dw: iw * s, dh: ih * s, dx: (bw - iw * s) / 2, dy: (bh - ih * s) / 2 };
  };
  if (ratio > 1.5 && ratio < 2.4) {
    const f = coverFit(w, h, OG_W, OG_H);
    og.ctx.drawImage(cov.c, f.dx, f.dy, f.dw, f.dh);
  } else {
    const f = coverFit(w, h, OG_W, OG_H);
    if ("filter" in og.ctx) og.ctx.filter = "blur(28px) brightness(0.65)";
    og.ctx.drawImage(cov.c, f.dx - 40, f.dy - 40, f.dw + 80, f.dh + 80);
    og.ctx.filter = "none";
    og.ctx.fillStyle = "rgba(0,0,0,0.25)";
    og.ctx.fillRect(0, 0, OG_W, OG_H);
    const s = Math.min((OG_W - 80) / w, (OG_H - 60) / h);
    const dw = w * s;
    const dh = h * s;
    og.ctx.shadowColor = "rgba(0,0,0,0.35)";
    og.ctx.shadowBlur = 30;
    og.ctx.drawImage(cov.c, (OG_W - dw) / 2, (OG_H - dh) / 2, dw, dh);
  }
  const ogBlob = await encode(og.c, false, OG_MAX_BYTES);

  // Color
  const tiny = canvas(48, 48);
  tiny.ctx.drawImage(cov.c, 0, 0, 48, 48);
  const color = colorFromPixels(tiny.ctx.getImageData(0, 0, 48, 48).data);

  if ("close" in img && typeof img.close === "function") img.close();

  const coverExt = coverBlob.type === "image/webp" ? "webp" : "jpg";
  return {
    cover: new File([coverBlob], `cover.${coverExt}`, { type: coverBlob.type }),
    og: new File([ogBlob], "preview.jpg", { type: "image/jpeg" }),
    width: w,
    height: h,
    url: URL.createObjectURL(coverBlob),
    originalBytes: file.size,
    color,
  };
}

function kb(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function attach(input: HTMLInputElement | null, file: File | null) {
  if (!input) return;
  const dt = new DataTransfer();
  if (file) dt.items.add(file);
  input.files = dt.files;
}

export function CoverPicker({
  initial,
  onChange,
  onColor,
  resetKey,
}: {
  initial: CoverValue;
  onChange: (v: CoverValue) => void;
  onColor: (hex: string) => void;
  /** Changes after each form submit; files are re-attached because React resets the form. */
  resetKey: unknown;
}) {
  const [current, setCurrent] = useState<CoverValue>(initial);
  const [processed, setProcessed] = useState<Processed | null>(null);
  const [removed, setRemoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const pickRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);
  const ogRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    attach(coverRef.current, processed?.cover ?? null);
    attach(ogRef.current, processed?.og ?? null);
  }, [processed, resetKey]);

  async function handle(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/") && !/\.(heic|heif)$/i.test(file.name)) {
      setError("Choose a picture (JPG, PNG, WebP or a phone photo).");
      return;
    }
    if (file.size > INPUT_MAX_BYTES) {
      setError("That picture is over 30 MB. Choose a smaller one.");
      return;
    }
    setBusy(true);
    try {
      const p = await processFile(file);
      if (processed) URL.revokeObjectURL(processed.url);
      setProcessed(p);
      setRemoved(false);
      const v = { url: p.url, width: p.width, height: p.height };
      setCurrent(v);
      onChange(v);
      if (p.color) onColor(p.color);
    } catch {
      setError("This picture couldn't be opened here. Try a JPG or PNG, or take a screenshot of it and upload that.");
    } finally {
      setBusy(false);
      if (pickRef.current) pickRef.current.value = "";
    }
  }

  function remove() {
    if (processed) URL.revokeObjectURL(processed.url);
    setProcessed(null);
    setCurrent(null);
    setRemoved(true);
    onChange(null);
  }

  return (
    <div>
      {/* What the form submits */}
      <input ref={coverRef} type="file" name="cover_file" className="hidden" tabIndex={-1} aria-hidden />
      <input ref={ogRef} type="file" name="cover_og" className="hidden" tabIndex={-1} aria-hidden />
      <input type="hidden" name="cover_width" value={processed?.width ?? ""} />
      <input type="hidden" name="cover_height" value={processed?.height ?? ""} />
      <input type="hidden" name="cover_remove" value={removed && !processed ? "1" : ""} />
      {/* The picker the host uses */}
      <input
        ref={pickRef}
        type="file"
        accept="image/*,.heic,.heif"
        className="sr-only"
        id="cover_pick"
        onChange={(e) => handle(e.target.files?.[0])}
      />

      {current ? (
        <div className="flex items-start gap-4 rounded-2xl border border-slate-200 p-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
          <img src={current.url} alt="Invitation picture" className="h-24 w-24 shrink-0 rounded-xl object-cover sm:h-28 sm:w-28" />
          <div className="min-w-0 flex-1 py-1">
            <p className="text-sm font-medium text-ink">{processed ? "New picture, saved when you save the event" : "Current picture"}</p>
            {processed && (
              <p className="mt-0.5 text-xs text-emerald-700">
                Shrunk from {kb(processed.originalBytes)} to {kb(processed.cover.size)}
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <label htmlFor="cover_pick" className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 px-3.5 text-sm font-medium text-ink hover:border-slate-300">
                <RefreshCw size={14} /> Replace
              </label>
              <button type="button" onClick={remove} className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium text-red-700 hover:bg-red-50">
                <Trash2 size={14} /> Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <label
          htmlFor="cover_pick"
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handle(e.dataTransfer.files?.[0]);
          }}
          className={`flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${
            dragging ? "border-brand-500 bg-blue-50" : "border-slate-300 hover:border-slate-400 hover:bg-slate-50"
          }`}
        >
          {busy ? (
            <Loader2 size={26} className="animate-spin text-brand-600" />
          ) : (
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-brand-600">
              <ImagePlus size={22} />
            </span>
          )}
          <span className="mt-3 text-sm font-semibold text-ink">{busy ? "Preparing your picture…" : "Add your invitation or a photo"}</span>
          <span className="mt-1 text-xs text-muted">A design from Canva, a photo of your printed card, or any picture. We shrink it automatically.</span>
        </label>
      )}
      {busy && current && <p className="mt-2 text-xs text-muted">Preparing your picture…</p>}
      {error && <p className="mt-2 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}
