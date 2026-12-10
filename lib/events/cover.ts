import "server-only";
import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { COVER_BUCKET } from "./design";

const COVER_MAX_BYTES = 3 * 1024 * 1024; // the browser sends ~200–900 KB; this is a safety cap
const OG_MAX_BYTES = 600 * 1024;

/** Check the file really is a WebP or JPEG by its first bytes (the browser's label can't be trusted). */
async function sniff(file: File): Promise<"image/webp" | "image/jpeg" | null> {
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return "image/jpeg";
  const ascii = String.fromCharCode(...head);
  if (ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP") return "image/webp";
  return null;
}

function fileFrom(formData: FormData, name: string) {
  const v = formData.get(name);
  return v instanceof File && v.size > 0 ? v : null;
}

function clampDim(v: FormDataEntryValue | null) {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 4000 ? n : null;
}

export type CoverPaths = { cover_image_path: string | null; og_image_path: string | null };

/**
 * Applies the picture part of the event form: a new picture (cover + link preview) or removal.
 * Returns an error message for the host, or null. Old files are deleted after the event row points
 * at the new ones, so a failure never leaves the invite without a picture.
 */
export async function applyCoverFromForm(
  supabase: SupabaseClient,
  eventId: string,
  formData: FormData,
  previous: CoverPaths | null
): Promise<string | null> {
  const cover = fileFrom(formData, "cover_file");
  const og = fileFrom(formData, "cover_og");
  const remove = formData.get("cover_remove") === "1";
  const old = [previous?.cover_image_path, previous?.og_image_path].filter((p): p is string => !!p);

  if (cover && og) {
    const [coverType, ogType] = await Promise.all([sniff(cover), sniff(og)]);
    if (!coverType || ogType !== "image/jpeg" || cover.size > COVER_MAX_BYTES || og.size > OG_MAX_BYTES) {
      return "That picture couldn't be used. Please choose it again.";
    }
    const id = randomUUID();
    const coverPath = `${eventId}/${id}.${coverType === "image/webp" ? "webp" : "jpg"}`;
    const ogPath = `${eventId}/${id}-preview.jpg`;
    const opts = { cacheControl: "31536000", upsert: false } as const;
    const storage = supabase.storage.from(COVER_BUCKET);
    // Send the bytes with an explicit type (a File would go as multipart and keep whatever type the browser claimed).
    const [coverBytes, ogBytes] = await Promise.all([cover.arrayBuffer(), og.arrayBuffer()]);
    const [a, b] = await Promise.all([
      storage.upload(coverPath, coverBytes, { ...opts, contentType: coverType }),
      storage.upload(ogPath, ogBytes, { ...opts, contentType: "image/jpeg" }),
    ]);
    if (a.error || b.error) {
      await storage.remove([coverPath, ogPath]);
      console.error("cover upload failed", a.error?.message, b.error?.message);
      return /bucket not found/i.test(`${a.error?.message} ${b.error?.message}`)
        ? "Picture storage isn't set up yet. Run supabase/migrations/004_invite_design.sql in Supabase, then try again."
        : "Your event was saved, but the picture couldn't be uploaded. Please try adding it again.";
    }
    const { error } = await supabase
      .from("events")
      .update({
        cover_image_path: coverPath,
        og_image_path: ogPath,
        cover_width: clampDim(formData.get("cover_width")),
        cover_height: clampDim(formData.get("cover_height")),
      })
      .eq("id", eventId);
    if (error) {
      await storage.remove([coverPath, ogPath]);
      return "Your event was saved, but the picture couldn't be attached. Please try again.";
    }
    if (old.length) await storage.remove(old);
    return null;
  }

  if (remove && old.length) {
    const { error } = await supabase
      .from("events")
      .update({ cover_image_path: null, og_image_path: null, cover_width: null, cover_height: null })
      .eq("id", eventId);
    if (!error) await supabase.storage.from(COVER_BUCKET).remove(old);
  }
  return null;
}
