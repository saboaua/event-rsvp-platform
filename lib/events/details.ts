// Phase 2 invite details: program, links, gallery and the host's RSVP questions.
// Shared by the editor (client), the invite page and the RSVP forms. Limits match migration 006.
import { z } from "zod";

export const LIMITS = { schedule: 20, links: 6, gallery: 8, questions: 8, options: 10, dressCode: 200 } as const;

export const LINK_KINDS = [
  { value: "registry", label: "Gift registry" },
  { value: "music", label: "Playlist" },
  { value: "website", label: "Website" },
  { value: "other", label: "Link" },
] as const;
export type LinkKind = (typeof LINK_KINDS)[number]["value"];

export const QUESTION_TYPES = [
  { value: "choice", label: "Pick one", hint: "e.g. meal choice" },
  { value: "text", label: "Short answer", hint: "e.g. song request, allergies" },
  { value: "yesno", label: "Yes / no", hint: "e.g. need the shuttle?" },
] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number]["value"];

export type ScheduleItem = { time: string; title: string };
export type EventLink = { kind: LinkKind; label: string; url: string };
export type GalleryPhoto = { path: string; w: number; h: number };
export type RsvpQuestion = {
  id: string;
  label: string;
  type: QuestionType;
  options: string[];
  required: boolean;
  per_person: boolean;
};
export type Answers = Record<string, string>;

const httpUrl = z
  .string()
  .trim()
  .max(500)
  .transform((v) => (v && !/^https?:\/\//i.test(v) ? `https://${v}` : v))
  .refine((v) => {
    try {
      const u = new URL(v);
      return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.includes(".");
    } catch {
      return false;
    }
  }, "Enter a full web address, like https://example.com");

export const scheduleSchema = z
  .array(z.object({ time: z.string().trim().max(20), title: z.string().trim().min(1, "Add what happens.").max(80) }))
  .max(LIMITS.schedule);

export const linksSchema = z
  .array(
    z.object({
      kind: z.enum(LINK_KINDS.map((k) => k.value) as [LinkKind, ...LinkKind[]]),
      label: z.string().trim().max(40),
      url: httpUrl,
    })
  )
  .max(LIMITS.links);

export const gallerySchema = z
  .array(z.object({ path: z.string().max(200), w: z.number().int().min(1).max(4000), h: z.number().int().min(1).max(4000) }))
  .max(LIMITS.gallery);

export const questionsSchema = z
  .array(
    z
      .object({
        id: z.string().regex(/^[a-z0-9]{4,12}$/),
        label: z.string().trim().min(1, "Write the question.").max(120),
        type: z.enum(["choice", "text", "yesno"]),
        options: z.array(z.string().trim().min(1).max(60)).max(LIMITS.options),
        required: z.boolean(),
        per_person: z.boolean(),
      })
      .refine((q) => q.type !== "choice" || q.options.length >= 2, "Give at least two choices.")
      .transform((q) => ({ ...q, options: q.type === "choice" ? [...new Set(q.options)] : [] }))
  )
  .max(LIMITS.questions);

/** Parse a JSON hidden field; returns null when it isn't valid JSON. */
export function parseJsonField(value: FormDataEntryValue | null): unknown {
  try {
    return JSON.parse(String(value ?? "[]"));
  } catch {
    return null;
  }
}

export function newQuestionId() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");
}

export function linkLabel(link: EventLink) {
  return link.label || LINK_KINDS.find((k) => k.value === link.kind)?.label || "Link";
}

/** Answers from a form: q_<id> for the guest, guest_q_<row>_<id> for plus-one rows. */
export function readAnswers(formData: FormData, questions: RsvpQuestion[], prefix = "q_") {
  const out: Answers = {};
  for (const q of questions) {
    const v = String(formData.get(`${prefix}${q.id}`) ?? "").trim();
    if (v) out[q.id] = v.slice(0, 500);
  }
  return out;
}

/** Same checks the database makes, so guests see the problem next to the right field. */
export function missingRequired(questions: RsvpQuestion[], answers: Answers, perPerson: boolean) {
  return questions.filter((q) => q.required && q.per_person === perPerson && !answers[q.id]).map((q) => q.id);
}

export function displayAnswer(q: RsvpQuestion, value: string | undefined) {
  if (!value) return null;
  if (q.type === "yesno") return value === "yes" ? "Yes" : "No";
  return value;
}
