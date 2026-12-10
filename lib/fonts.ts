import localFont from "next/font/local";
import type { TitleFont } from "@/lib/events/design";

// Invitation title fonts, served from this site (no Google Fonts request, nothing shared about guests).
// Only the "latin" files are bundled; a font is only downloaded on pages that use it.
const elegant = localFont({
  src: [
    { path: "../node_modules/@fontsource/playfair-display/files/playfair-display-latin-600-normal.woff2", weight: "600" },
    { path: "../node_modules/@fontsource/playfair-display/files/playfair-display-latin-700-normal.woff2", weight: "700" },
  ],
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
});
const script = localFont({
  src: "../node_modules/@fontsource/great-vibes/files/great-vibes-latin-400-normal.woff2",
  weight: "400",
  display: "swap",
  fallback: ["Snell Roundhand", "Segoe Script", "cursive"],
});
const playful = localFont({
  src: [
    { path: "../node_modules/@fontsource/fredoka/files/fredoka-latin-500-normal.woff2", weight: "500" },
    { path: "../node_modules/@fontsource/fredoka/files/fredoka-latin-600-normal.woff2", weight: "600" },
  ],
  display: "swap",
  fallback: ["ui-rounded", "Arial Rounded MT Bold", "sans-serif"],
});
const bold = localFont({
  src: "../node_modules/@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff2",
  weight: "400",
  display: "swap",
  fallback: ["Impact", "Arial Narrow", "sans-serif"],
});

/** Class names for a title in the chosen font (size tweaks keep each font optically similar). */
export function titleFontClass(font: TitleFont | string | null | undefined) {
  switch (font) {
    case "elegant":
      return `${elegant.className} font-semibold tracking-tight`;
    case "script":
      return `${script.className} font-normal tracking-normal text-[1.35em] leading-[1.1]`;
    case "playful":
      return `${playful.className} font-semibold tracking-tight`;
    case "bold":
      return `${bold.className} font-normal uppercase tracking-wide text-[1.15em] leading-[0.95]`;
    default:
      return "font-semibold tracking-tight";
  }
}
