// The top of an invitation, in the host's chosen layout, color and font.
// Server-safe (no hooks): used on the public invite page and in the editor's live preview.
import type { ReactNode } from "react";
import type { CoverLayout } from "@/lib/events/design";

type Props = {
  title: string;
  eyebrow?: string | null;
  coverUrl?: string | null;
  coverWidth?: number | null;
  coverHeight?: number | null;
  layout: CoverLayout;
  accent: string;
  fontClass: string;
  /** Buttons under the title, e.g. "RSVP now". */
  children?: ReactNode;
  /** Smaller type for the editor preview. */
  compact?: boolean;
};

export function InviteHero({ title, eyebrow, coverUrl, coverWidth, coverHeight, layout, accent, fontClass, children, compact = false }: Props) {
  const titleSize = compact ? "text-2xl" : "text-[2rem] sm:text-5xl";
  const pad = compact ? "px-5 py-6" : "px-7 py-10 sm:px-10 sm:py-14";
  const dims = coverWidth && coverHeight ? { width: coverWidth, height: coverHeight } : {};

  const Eyebrow = ({ light }: { light: boolean }) =>
    eyebrow ? (
      <p
        className={`text-xs font-semibold uppercase tracking-[0.18em] ${light ? "text-white/80" : ""}`}
        style={light ? undefined : { color: accent }}
      >
        {eyebrow}
      </p>
    ) : null;

  // No picture, or the title-on-picture layout: one colored/photo panel with white text.
  if (!coverUrl || layout === "overlay") {
    return (
      <div
        className={`relative overflow-hidden text-white ${coverUrl ? (compact ? "min-h-[220px]" : "min-h-[340px] sm:min-h-[440px]") : ""} flex flex-col justify-end`}
        style={coverUrl ? undefined : { background: `linear-gradient(135deg, ${accent} 0%, color-mix(in srgb, ${accent} 70%, #000) 100%)` }}
      >
        {coverUrl && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- already resized on upload; served from Supabase Storage */}
            <img src={coverUrl} alt="" {...dims} fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/0" aria-hidden />
          </>
        )}
        <div className={`relative ${pad}`}>
          <Eyebrow light />
          <h1 className={`mt-3 ${titleSize} leading-tight ${fontClass}`}>{title}</h1>
          {children}
        </div>
      </div>
    );
  }

  // The picture shown whole: the host's own invitation card (picture only) or a photo with the title under it.
  return (
    <div>
      {/* eslint-disable-next-line @next/next/no-img-element -- already resized on upload; served from Supabase Storage */}
      <img
        src={coverUrl}
        alt={layout === "image_only" ? `Invitation: ${title}` : ""}
        {...dims}
        fetchPriority="high"
        className="block h-auto w-full"
      />
      {layout === "image_only" ? (
        <>
          <h1 className="sr-only">{title}</h1>
          {children && <div className={compact ? "px-5 pt-4" : "px-7 pt-6 sm:px-10"}>{children}</div>}
        </>
      ) : (
        <div className={compact ? "px-5 pt-5" : "px-7 pt-8 sm:px-10 sm:pt-10"}>
          <Eyebrow light={false} />
          <h1 className={`mt-2 ${titleSize} leading-tight text-ink ${fontClass}`}>{title}</h1>
          {children}
        </div>
      )}
    </div>
  );
}
