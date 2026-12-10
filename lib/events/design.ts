// Invitation design: layouts, fonts, colors. Shared by the editor (client) and the invite page (server).

export const COVER_LAYOUTS = [
  { value: "overlay", label: "Title on picture", hint: "Photo fills the top, title written over it" },
  { value: "above", label: "Title under picture", hint: "Picture first, title below it" },
  { value: "image_only", label: "Picture only", hint: "Your invitation already has the text on it" },
] as const;
export type CoverLayout = (typeof COVER_LAYOUTS)[number]["value"];

export const TITLE_FONTS = [
  { value: "modern", label: "Modern" },
  { value: "elegant", label: "Elegant" },
  { value: "script", label: "Script" },
  { value: "playful", label: "Playful" },
  { value: "bold", label: "Bold" },
] as const;
export type TitleFont = (typeof TITLE_FONTS)[number]["value"];

export const COLOR_SWATCHES = [
  "#2864d7", // Gather blue
  "#4f46e5", // indigo
  "#7e22ce", // plum
  "#be185d", // rose
  "#b91c1c", // red
  "#b45309", // amber
  "#047857", // emerald
  "#0f766e", // teal
  "#172033", // ink
] as const;

export const DEFAULT_ACCENT = "#2864d7";
export const COVER_BUCKET = "event-covers";
export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function isLayout(v: unknown): v is CoverLayout {
  return COVER_LAYOUTS.some((l) => l.value === v);
}
export function isFont(v: unknown): v is TitleFont {
  return TITLE_FONTS.some((f) => f.value === v);
}

function hexToRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex([r, g, b]: number[]) {
  return `#${[r, g, b].map((c) => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, "0")).join("")}`;
}
function luminance([r, g, b]: number[]) {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** White text must stay readable on the accent (WCAG AA, 4.5:1): darken until it is. */
export function readableAccent(hex: string | null | undefined) {
  if (!hex || !/^#[0-9a-f]{6}$/i.test(hex)) return DEFAULT_ACCENT;
  let rgb = hexToRgb(hex.toLowerCase());
  for (let i = 0; i < 20 && 1.05 / (luminance(rgb) + 0.05) < 4.5; i++) rgb = rgb.map((c) => c * 0.9);
  return rgbToHex(rgb);
}

/** A lighter, see-through tint of the accent for backgrounds. */
export function accentTint(hex: string, alpha = 0.1) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Public URL of a file in the covers bucket. */
export function coverUrl(path: string | null | undefined) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  if (!path || !base) return null;
  return `${base.replace(/\/+$/, "")}/storage/v1/object/public/${COVER_BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}`;
}

/**
 * Picks a lively color from a small RGBA pixel buffer (e.g. a 48×48 canvas):
 * the most common saturated hue, then made readable. Runs in the browser.
 */
export function colorFromPixels(data: Uint8ClampedArray) {
  const buckets = new Map<number, { w: number; r: number; g: number; b: number }>();
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
    if (a < 200) continue;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const l = (max + min) / 510;
    const s = max === min ? 0 : (max - min) / (255 - Math.abs(max + min - 255));
    if (s < 0.25 || l < 0.15 || l > 0.85) continue;
    let h = 0;
    if (max === r) h = ((g - b) / (max - min) + 6) % 6;
    else if (max === g) h = (b - r) / (max - min) + 2;
    else h = (r - g) / (max - min) + 4;
    const key = Math.round(h * 4); // 24 hue buckets
    const bk = buckets.get(key) ?? { w: 0, r: 0, g: 0, b: 0 };
    bk.w += s; bk.r += r * s; bk.g += g * s; bk.b += b * s;
    buckets.set(key, bk);
  }
  let best: { w: number; r: number; g: number; b: number } | null = null;
  for (const bk of buckets.values()) if (!best || bk.w > best.w) best = bk;
  if (!best || best.w < 3) return null; // mostly black/white/grey picture
  return readableAccent(rgbToHex([best.r / best.w, best.g / best.w, best.b / best.w]));
}
