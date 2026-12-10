// Browser-only picture helpers: open any photo (respecting phone rotation), shrink it and
// re-encode it. Re-drawing on a canvas also drops hidden photo data such as GPS location.

export async function decodeImage(file: File): Promise<{ img: CanvasImageSource; width: number; height: number; close: () => void }> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    return { img: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const el = new Image();
      el.src = url;
      await el.decode();
      return { img: el, width: el.naturalWidth, height: el.naturalHeight, close: () => {} };
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

export function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  return { c, ctx };
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Smallest good-looking file under maxBytes: WebP if the browser can write it, else JPEG. */
export async function encodeCanvas(canvas: HTMLCanvasElement, preferWebp: boolean, maxBytes: number) {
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

/** Shrink a photo so its longest side is at most maxSide; returns the canvas and file. */
export async function shrinkPhoto(file: File, maxSide: number, maxBytes: number) {
  const { img, width, height, close } = await decodeImage(file);
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const w = Math.round(width * scale);
  const h = Math.round(height * scale);
  const { c, ctx } = makeCanvas(w, h);
  ctx.drawImage(img, 0, 0, w, h);
  close();
  const blob = await encodeCanvas(c, true, maxBytes);
  const file2 = new File([blob], `photo.${blob.type === "image/webp" ? "webp" : "jpg"}`, { type: blob.type });
  return { canvas: c, file: file2, width: w, height: h };
}

export function attachFiles(input: HTMLInputElement | null, files: File[]) {
  if (!input) return;
  const dt = new DataTransfer();
  files.forEach((f) => dt.items.add(f));
  input.files = dt.files;
}

export function formatBytes(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export const MAX_INPUT_BYTES = 30 * 1024 * 1024;
export function isPictureFile(file: File) {
  return file.type.startsWith("image/") || /\.(heic|heif)$/i.test(file.name);
}
