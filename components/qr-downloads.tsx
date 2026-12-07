"use client";

import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Download, FileImage, Printer, Share2 } from "lucide-react";
import { buttonClass } from "@/components/ui";

type Props = {
  url: string;
  slug: string;
  title: string;
  dateLine: string;
  placeLine?: string;
};

const INK = "#172033";
const FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
const QR_OPTS = { errorCorrectionLevel: "Q" as const, margin: 2, color: { dark: INK, light: "#FFFFFF" } };

function canvasToBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG export failed"))), "image/png")
  );
}

/** Plain, high-resolution QR code (1024 px) — sharp enough for print. */
async function plainPng(url: string) {
  const canvas = document.createElement("canvas");
  await QRCode.toCanvas(canvas, url, { ...QR_OPTS, width: 1024 });
  return canvasToBlob(canvas);
}

/** Break text into lines that fit `maxWidth`, at most `maxLines` (last line gets "…"). */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) line = test;
    else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 1) last = last.slice(0, -1);
    kept[maxLines - 1] = `${last}…`;
    return kept;
  }
  return lines;
}

/** Printable card: event name, date, QR, "Scan to RSVP" and the link (1200 × 1600 px, 3:4 like a flyer). */
async function cardPng({ url, title, dateLine, placeLine }: Props) {
  const W = 1200;
  const H = 1600;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, W, H);
  // Brand band
  const grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, "#2864D7");
  grad.addColorStop(1, "#4F46E5");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, 24);

  ctx.textAlign = "center";
  ctx.fillStyle = "#2864D7";
  ctx.font = `600 34px ${FONT}`;
  ctx.fillText("YOU'RE INVITED", W / 2, 130);

  ctx.fillStyle = INK;
  ctx.font = `700 76px ${FONT}`;
  const titleLines = wrap(ctx, title, W - 160, 2);
  titleLines.forEach((l, i) => ctx.fillText(l, W / 2, 235 + i * 88));
  let y = 235 + (titleLines.length - 1) * 88 + 70;

  ctx.fillStyle = "#475467";
  ctx.font = `500 38px ${FONT}`;
  ctx.fillText(dateLine, W / 2, y);
  if (placeLine) {
    y += 54;
    ctx.font = `400 36px ${FONT}`;
    ctx.fillText(wrap(ctx, placeLine, W - 160, 1)[0], W / 2, y);
  }

  // QR in a soft frame
  const qrSize = 720;
  const qrTop = Math.max(y + 60, 520);
  const qrCanvas = document.createElement("canvas");
  await QRCode.toCanvas(qrCanvas, url, { ...QR_OPTS, margin: 1, width: qrSize });
  ctx.fillStyle = "#F7F8FA";
  ctx.beginPath();
  ctx.roundRect((W - qrSize) / 2 - 40, qrTop - 40, qrSize + 80, qrSize + 80, 48);
  ctx.fill();
  ctx.drawImage(qrCanvas, (W - qrSize) / 2, qrTop, qrSize, qrSize);

  const textTop = qrTop + qrSize + 110;
  ctx.fillStyle = INK;
  ctx.font = `700 48px ${FONT}`;
  ctx.fillText("Scan to RSVP", W / 2, textTop);
  ctx.fillStyle = "#667085";
  ctx.font = `400 30px ${FONT}`;
  ctx.fillText(wrap(ctx, url.replace(/^https?:\/\//, ""), W - 160, 1)[0], W / 2, textTop + 54);

  return canvasToBlob(canvas);
}

async function svgFile(url: string) {
  const svg = await QRCode.toString(url, { ...QR_OPTS, type: "svg" });
  return new Blob([svg], { type: "image/svg+xml" });
}

function saveBlob(blob: Blob, filename: string) {
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export function QrDownloads(props: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [canShareFiles, setCanShareFiles] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  useEffect(() => {
    // Phones: the share sheet lets people "Save Image" to Photos or send it on WhatsApp.
    try {
      const probe = new File([new Blob()], "qr.png", { type: "image/png" });
      setCanShareFiles(!!navigator.canShare?.({ files: [probe] }) && window.matchMedia("(pointer: coarse)").matches);
    } catch {
      setCanShareFiles(false);
    }
  }, []);

  async function run(kind: "png" | "card" | "svg" | "share") {
    setBusy(kind);
    try {
      if (kind === "share") {
        const blob = await cardPng(props);
        const file = new File([blob], `${props.slug}-invite.png`, { type: "image/png" });
        await navigator.share({ files: [file], title: props.title, text: `RSVP: ${props.url}` });
      } else if (kind === "png") saveBlob(await plainPng(props.url), `${props.slug}-qr.png`);
      else if (kind === "card") saveBlob(await cardPng(props), `${props.slug}-invite-card.png`);
      else saveBlob(await svgFile(props.url), `${props.slug}-qr.svg`);
      setOpen(false);
    } catch (e) {
      // Closing the share sheet throws AbortError; that's not an error for the user.
      if ((e as Error).name !== "AbortError") console.warn(e);
    } finally {
      setBusy(null);
    }
  }

  const item =
    "flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-slate-50 active:bg-slate-100 disabled:opacity-60";

  return (
    <div ref={rootRef} className="relative">
      <div className="flex gap-2">
        {canShareFiles && (
          <button type="button" onClick={() => run("share")} disabled={!!busy} className={buttonClass("primary", "sm")}>
            <Share2 size={15} /> {busy === "share" ? "Preparing…" : "Save / Share"}
          </button>
        )}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="menu"
          className={buttonClass("secondary", "sm")}
        >
          <Download size={15} /> Download <ChevronDown size={14} className={`transition ${open ? "rotate-180" : ""}`} />
        </button>
      </div>

      {open && (
        <div role="menu" className="animate-pop-in absolute left-1/2 z-20 mt-2 w-72 -translate-x-1/2 rounded-2xl border border-slate-100 bg-white p-1.5 text-sm shadow-soft">
          <button role="menuitem" type="button" className={item} onClick={() => run("png")} disabled={!!busy}>
            <FileImage size={18} className="mt-0.5 shrink-0 text-brand-600" />
            <span>
              <span className="block font-semibold text-ink">QR code (PNG)</span>
              <span className="block text-xs text-muted">1024 × 1024 px, for chats, slides and posts</span>
            </span>
          </button>
          <button role="menuitem" type="button" className={item} onClick={() => run("card")} disabled={!!busy}>
            <Printer size={18} className="mt-0.5 shrink-0 text-brand-600" />
            <span>
              <span className="block font-semibold text-ink">Invitation card (PNG)</span>
              <span className="block text-xs text-muted">Event name, date, QR and link, ready to print</span>
            </span>
          </button>
          <button role="menuitem" type="button" className={item} onClick={() => run("svg")} disabled={!!busy}>
            <FileImage size={18} className="mt-0.5 shrink-0 text-muted" />
            <span>
              <span className="block font-semibold text-ink">QR code (SVG)</span>
              <span className="block text-xs text-muted">Vector, for print shops and large banners</span>
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
