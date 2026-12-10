import "server-only";
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { COVER_BUCKET } from "./design";
import { LIMITS, gallerySchema, parseJsonField, type GalleryPhoto } from "./details";

const PHOTO_MAX_BYTES = 1.5 * 1024 * 1024; // the browser sends ≤ ~700 KB

async function isPicture(file: File) {
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return "image/jpeg";
  const ascii = String.fromCharCode(...head);
  return ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP" ? "image/webp" : null;
}

/**
 * Applies the gallery part of the event form: keeps the photos the host kept (only ones that
 * already belonged to this event), uploads new ones, and deletes removed ones.
 * Returns an error message for the host, or null.
 */
export async function applyGalleryFromForm(
  supabase: SupabaseClient,
  eventId: string,
  formData: FormData,
  previous: GalleryPhoto[]
): Promise<string | null> {
  const keepRaw = gallerySchema.safeParse(parseJsonField(formData.get("gallery_keep")));
  const prevPaths = new Set(previous.map((p) => p.path));
  const kept = (keepRaw.success ? keepRaw.data : previous).filter((p) => prevPaths.has(p.path));

  const files = formData.getAll("gallery_files").filter((f): f is File => f instanceof File && f.size > 0);
  const sizes = parseJsonField(formData.get("gallery_new_sizes"));
  const room = Math.max(0, LIMITS.gallery - kept.length);

  const storage = supabase.storage.from(COVER_BUCKET);
  const uploaded: GalleryPhoto[] = [];
  let failed = false;
  for (const [i, file] of files.slice(0, room).entries()) {
    const type = await isPicture(file);
    const size = Array.isArray(sizes) ? sizes[i] : null;
    const w = Number(size?.w);
    const h = Number(size?.h);
    if (!type || file.size > PHOTO_MAX_BYTES || !(w >= 1 && w <= 4000 && h >= 1 && h <= 4000)) {
      failed = true;
      continue;
    }
    const path = `${eventId}/gallery/${randomUUID()}.${type === "image/webp" ? "webp" : "jpg"}`;
    const { error } = await storage.upload(path, await file.arrayBuffer(), { contentType: type, cacheControl: "31536000", upsert: false });
    if (error) failed = true;
    else uploaded.push({ path, w: Math.round(w), h: Math.round(h) });
  }

  const next = [...kept, ...uploaded];
  const removed = previous.filter((p) => !next.some((n) => n.path === p.path)).map((p) => p.path);
  const changed = uploaded.length > 0 || removed.length > 0 || kept.length !== previous.length;
  if (changed) {
    const { error } = await supabase.from("events").update({ gallery: next }).eq("id", eventId);
    if (error) {
      if (uploaded.length) await storage.remove(uploaded.map((u) => u.path));
      return "Your event was saved, but the photo gallery couldn't be updated. Please try again.";
    }
    if (removed.length) await storage.remove(removed);
  }
  return failed ? "Your event was saved, but some gallery photos couldn't be uploaded. Please add them again." : null;
}
