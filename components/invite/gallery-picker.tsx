"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { MAX_INPUT_BYTES, attachFiles, formatBytes, isPictureFile, shrinkPhoto } from "@/lib/client/image";
import { LIMITS, type GalleryPhoto } from "@/lib/events/details";

const MAX_SIDE = 1600;
const MAX_BYTES = 700 * 1024;

type Existing = GalleryPhoto & { url: string };
type Added = { file: File; url: string; w: number; h: number; original: number };

/** Extra photos for the invite. New ones are shrunk on the device and sent with the event form. */
export function GalleryPicker({ existing, resetKey }: { existing: Existing[]; resetKey: unknown }) {
  const [kept, setKept] = useState<Existing[]>(existing);
  const [added, setAdded] = useState<Added[]>([]);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const filesRef = useRef<HTMLInputElement>(null);
  const pickRef = useRef<HTMLInputElement>(null);
  const room = LIMITS.gallery - kept.length - added.length;

  // React resets the form after each save attempt; put the new photos back.
  useEffect(() => attachFiles(filesRef.current, added.map((a) => a.file)), [added, resetKey]);

  async function handle(list: FileList | null) {
    if (!list?.length) return;
    setError(null);
    const files = Array.from(list).slice(0, room);
    if (list.length > room) setError(`You can add up to ${LIMITS.gallery} photos. The first ${room} were added.`);
    setBusy(files.length);
    for (const f of files) {
      if (!isPictureFile(f) || f.size > MAX_INPUT_BYTES) {
        setError("Some files weren't pictures or were over 30 MB, so they were skipped.");
        setBusy((n) => n - 1);
        continue;
      }
      try {
        const p = await shrinkPhoto(f, MAX_SIDE, MAX_BYTES);
        setAdded((a) => [...a, { file: p.file, url: URL.createObjectURL(p.file), w: p.width, h: p.height, original: f.size }]);
      } catch {
        setError("A photo couldn't be opened here. Try a JPG or PNG.");
      }
      setBusy((n) => n - 1);
    }
    if (pickRef.current) pickRef.current.value = "";
  }

  const savedBytes = added.reduce((n, a) => n + a.original - a.file.size, 0);

  return (
    <div>
      <input type="hidden" name="gallery_keep" value={JSON.stringify(kept.map(({ path, w, h }) => ({ path, w, h })))} />
      <input type="hidden" name="gallery_new_sizes" value={JSON.stringify(added.map(({ w, h }) => ({ w, h })))} />
      <input ref={filesRef} type="file" name="gallery_files" multiple className="hidden" tabIndex={-1} aria-hidden />
      <input ref={pickRef} id="gallery_pick" type="file" accept="image/*,.heic,.heif" multiple className="sr-only" onChange={(e) => handle(e.target.files)} />

      <p className="text-sm font-medium text-ink">Photo gallery</p>
      <p className="mt-0.5 text-xs text-muted">Optional. Up to {LIMITS.gallery} photos, e.g. the two of you, the venue, last year&apos;s party.</p>
      <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {kept.map((p) => (
          <li key={p.path} className="relative aspect-square overflow-hidden rounded-xl bg-slate-100">
            {/* eslint-disable-next-line @next/next/no-img-element -- stored photo */}
            <img src={p.url} alt="" className="h-full w-full object-cover" />
            <button type="button" onClick={() => setKept((k) => k.filter((x) => x.path !== p.path))} aria-label="Remove photo" className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white">
              <X size={15} />
            </button>
          </li>
        ))}
        {added.map((a, i) => (
          <li key={a.url} className="relative aspect-square overflow-hidden rounded-xl bg-slate-100 ring-2 ring-emerald-400">
            {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
            <img src={a.url} alt="" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => {
                URL.revokeObjectURL(a.url);
                setAdded((list) => list.filter((_, j) => j !== i));
              }}
              aria-label="Remove new photo"
              className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white"
            >
              <X size={15} />
            </button>
          </li>
        ))}
        {Array.from({ length: busy }).map((_, i) => (
          <li key={`busy-${i}`} className="flex aspect-square items-center justify-center rounded-xl bg-slate-100">
            <Loader2 size={20} className="animate-spin text-brand-600" />
          </li>
        ))}
        {room > 0 && busy === 0 && (
          <li>
            <label htmlFor="gallery_pick" className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 text-muted hover:border-slate-400 hover:bg-slate-50">
              <ImagePlus size={20} />
              <span className="mt-1 text-xs font-medium">Add photos</span>
            </label>
          </li>
        )}
      </ul>
      {added.length > 0 && (
        <p className="mt-2 text-xs text-emerald-700">
          {added.length} new {added.length === 1 ? "photo" : "photos"} ready, {formatBytes(savedBytes)} saved by shrinking. Uploaded when you save.
        </p>
      )}
      {error && <p className="mt-2 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}
