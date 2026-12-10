"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

type Photo = { url: string; w: number; h: number };

/** Photo grid; tapping a photo opens it full screen. Swipe or arrow keys to move between photos. */
export function GalleryViewer({ photos, title }: { photos: Photo[]; title: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open !== null && !d.open) d.showModal();
    if (open === null && d.open) d.close();
  }, [open]);

  const go = (dir: -1 | 1) => setOpen((i) => (i === null ? i : (i + dir + photos.length) % photos.length));

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const cols = photos.length === 1 ? "grid-cols-1" : photos.length === 2 || photos.length === 4 ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3";

  return (
    <>
      <ul className={`grid gap-2 ${cols}`}>
        {photos.map((p, i) => (
          <li key={p.url} className={photos.length === 3 && i === 0 ? "col-span-2 sm:col-span-1" : ""}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              className="block w-full overflow-hidden rounded-xl bg-slate-100"
              aria-label={`Open photo ${i + 1} of ${photos.length}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- already resized on upload */}
              <img
                src={p.url}
                alt=""
                width={p.w}
                height={p.h}
                loading="lazy"
                decoding="async"
                className={`w-full object-cover transition hover:scale-[1.02] ${photos.length === 1 ? "h-auto max-h-[28rem]" : "aspect-square"}`}
              />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        onClose={() => setOpen(null)}
        onClick={(e) => e.target === dialogRef.current && setOpen(null)}
        aria-label={`${title} photos`}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-black/95 p-0 text-white backdrop:bg-black/80"
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
          touchX.current = null;
        }}
      >
        {open !== null && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between px-4 pb-2 pt-[calc(0.75rem+var(--safe-top))]">
              <span className="text-sm text-white/80">
                {open + 1} / {photos.length}
              </span>
              <button type="button" onClick={() => setOpen(null)} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10">
                <X size={22} />
              </button>
            </div>
            <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-[calc(1rem+var(--safe-bottom))]">
              {/* eslint-disable-next-line @next/next/no-img-element -- already resized on upload */}
              <img src={photos[open].url} alt={`Photo ${open + 1}`} className="max-h-full max-w-full object-contain" />
              {photos.length > 1 && (
                <>
                  <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="absolute left-2 flex h-11 w-11 items-center justify-center rounded-full bg-black/40 hover:bg-black/60">
                    <ChevronLeft size={22} />
                  </button>
                  <button type="button" onClick={() => go(1)} aria-label="Next photo" className="absolute right-2 flex h-11 w-11 items-center justify-center rounded-full bg-black/40 hover:bg-black/60">
                    <ChevronRight size={22} />
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
