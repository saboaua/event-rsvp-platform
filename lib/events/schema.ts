import { z } from "zod";
import { isValidTimeZone, zonedLocalToUtc } from "./datetime";
import { firstFieldErrors } from "@/lib/validation";
import {
  LIMITS,
  linksSchema,
  parseJsonField,
  questionsSchema,
  scheduleSchema,
  type EventLink,
  type GalleryPhoto,
  type RsvpQuestion,
  type ScheduleItem,
} from "./details";
import { SLUG_RE, isFont, isLayout, readableAccent, type CoverLayout, type TitleFont } from "./design";

export const EVENT_CATEGORIES = [
  { value: "birthday", label: "Birthday" },
  { value: "wedding", label: "Wedding" },
  { value: "private_party", label: "Private party" },
  { value: "corporate", label: "Corporate event" },
  { value: "conference", label: "Conference" },
  { value: "sports", label: "Sports event" },
  { value: "cultural", label: "Cultural event" },
  { value: "fundraiser", label: "Fundraiser" },
  { value: "other", label: "Other" },
] as const;

export function categoryLabel(value: string | null | undefined) {
  return EVENT_CATEGORIES.find((c) => c.value === value)?.label ?? null;
}

export type EventStatus = "draft" | "published" | "archived";

export type EventRow = {
  id: string;
  owner_id: string;
  title: string;
  slug: string;
  category: string | null;
  description: string | null;
  image_url: string | null;
  starts_at: string;
  ends_at: string | null;
  timezone: string;
  venue_name: string | null;
  venue_address: string | null;
  rsvp_deadline: string | null;
  capacity: number | null;
  max_plus_ones: number;
  allow_plus_ones: boolean;
  allow_guest_edits: boolean;
  require_ticket: boolean;
  status: EventStatus;
  cover_image_path?: string | null;
  og_image_path?: string | null;
  cover_width?: number | null;
  cover_height?: number | null;
  cover_layout?: CoverLayout;
  theme_color?: string | null;
  title_font?: TitleFont;
  preview_show_location?: boolean;
  dress_code?: string | null;
  schedule?: ScheduleItem[];
  links?: EventLink[];
  gallery?: GalleryPhoto[];
  show_guest_list?: boolean;
  rsvp_questions?: RsvpQuestion[];
  created_at: string;
  updated_at: string;
  /** Set by a Gather admin (migration 007). */
  hidden_at?: string | null;
  hidden_reason?: string | null;
};

/** Raw text values from the form, echoed back so the form keeps what the user typed. */
export type EventFormValues = {
  title: string;
  category: string;
  description: string;
  starts_at: string;
  ends_at: string;
  timezone: string;
  venue_name: string;
  venue_address: string;
  rsvp_deadline: string;
  capacity: string;
  allow_plus_ones: boolean;
  max_plus_ones: string;
  allow_guest_edits: boolean;
  require_ticket: boolean;
  slug: string;
  cover_layout: string;
  theme_color: string;
  title_font: string;
  preview_show_location: boolean;
  dress_code: string;
  schedule_json: string;
  links_json: string;
  questions_json: string;
  show_guest_list: boolean;
};

export type EventFieldErrors = Partial<Record<keyof EventFormValues, string>>;

export type EventFormState = {
  error?: string;
  fieldErrors?: EventFieldErrors;
  values?: EventFormValues;
};

export const MAX_PLUS_ONES_LIMIT = 10;

export function readEventForm(formData: FormData): EventFormValues {
  const s = (k: string) => String(formData.get(k) ?? "").trim();
  return {
    title: s("title"),
    category: s("category"),
    description: s("description"),
    starts_at: s("starts_at"),
    ends_at: s("ends_at"),
    timezone: s("timezone"),
    venue_name: s("venue_name"),
    venue_address: s("venue_address"),
    rsvp_deadline: s("rsvp_deadline"),
    capacity: s("capacity"),
    allow_plus_ones: formData.get("allow_plus_ones") === "on",
    max_plus_ones: s("max_plus_ones"),
    allow_guest_edits: formData.get("allow_guest_edits") === "on",
    require_ticket: formData.get("require_ticket") === "on",
    slug: s("slug").toLowerCase(),
    cover_layout: s("cover_layout") || "overlay",
    theme_color: s("theme_color").toLowerCase(),
    title_font: s("title_font") || "modern",
    preview_show_location: formData.get("preview_show_location") === "on",
    dress_code: s("dress_code"),
    schedule_json: String(formData.get("schedule_json") ?? "[]"),
    links_json: String(formData.get("links_json") ?? "[]"),
    questions_json: String(formData.get("questions_json") ?? "[]"),
    show_guest_list: formData.get("show_guest_list") === "on",
  };
}

const optionalText = (max: number) =>
  z
    .string()
    .max(max, `Use at most ${max} characters.`)
    .transform((v) => (v === "" ? null : v));

const baseSchema = z.object({
  title: z.string().min(1, "Give your event a name.").max(120, "Use at most 120 characters."),
  category: z
    .string()
    .refine((v) => v === "" || EVENT_CATEGORIES.some((c) => c.value === v), "Choose a category.")
    .transform((v) => (v === "" ? null : v)),
  description: optionalText(5000),
  timezone: z.string().refine(isValidTimeZone, "Choose a valid time zone."),
  starts_at: z.string().min(1, "Choose when the event starts."),
  ends_at: z.string(),
  rsvp_deadline: z.string(),
  venue_name: optionalText(200),
  venue_address: optionalText(500),
  capacity: z
    .string()
    .refine((v) => v === "" || (/^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 100000), "Enter a number from 1 to 100,000, or leave empty for no limit.")
    .transform((v) => (v === "" ? null : Number(v))),
  allow_plus_ones: z.boolean(),
  max_plus_ones: z.string(),
  allow_guest_edits: z.boolean(),
  require_ticket: z.boolean(),
  slug: z
    .string()
    .refine((v) => v === "" || (v.length >= 3 && v.length <= 60 && SLUG_RE.test(v)), "Use 3–60 lowercase letters, numbers and dashes, like ana-luis-wedding.")
    .transform((v) => (v === "" ? null : v)),
  cover_layout: z.string().refine(isLayout, "Choose a layout."),
  theme_color: z
    .string()
    .refine((v) => v === "" || /^#[0-9a-f]{6}$/.test(v), "Choose a color.")
    .transform((v) => (v === "" ? null : readableAccent(v))),
  title_font: z.string().refine(isFont, "Choose a font."),
  preview_show_location: z.boolean(),
});

export type EventInput = {
  title: string;
  category: string | null;
  description: string | null;
  timezone: string;
  starts_at: string;
  ends_at: string | null;
  rsvp_deadline: string | null;
  venue_name: string | null;
  venue_address: string | null;
  capacity: number | null;
  allow_plus_ones: boolean;
  max_plus_ones: number;
  allow_guest_edits: boolean;
  require_ticket: boolean;
  /** null = keep the current link name (edit) or make one from the title (new event). */
  slug: string | null;
  cover_layout: CoverLayout;
  theme_color: string | null;
  title_font: TitleFont;
  preview_show_location: boolean;
  dress_code: string | null;
  schedule: ScheduleItem[];
  links: EventLink[];
  rsvp_questions: RsvpQuestion[];
  show_guest_list: boolean;
};

/** Program, links and questions arrive as JSON from the editor; blank rows are dropped. */
function parseDetails(values: EventFormValues, fieldErrors: EventFieldErrors) {
  const firstIssue = (e: z.ZodError) => e.issues[0]?.message ?? "Please check this section.";

  const rawSchedule = parseJsonField(values.schedule_json);
  const schedule = scheduleSchema.safeParse(
    Array.isArray(rawSchedule) ? rawSchedule.filter((r) => r && (String(r.time ?? "").trim() || String(r.title ?? "").trim())) : rawSchedule
  );
  if (!schedule.success) fieldErrors.schedule_json = firstIssue(schedule.error);

  const rawLinks = parseJsonField(values.links_json);
  const links = linksSchema.safeParse(Array.isArray(rawLinks) ? rawLinks.filter((l) => l && String(l.url ?? "").trim()) : rawLinks);
  if (!links.success) fieldErrors.links_json = firstIssue(links.error);

  const questions = questionsSchema.safeParse(parseJsonField(values.questions_json));
  if (!questions.success) fieldErrors.questions_json = firstIssue(questions.error);

  if (values.dress_code.length > LIMITS.dressCode) fieldErrors.dress_code = `Use at most ${LIMITS.dressCode} characters.`;

  return {
    schedule: schedule.success ? schedule.data : [],
    links: links.success ? (links.data as EventLink[]) : [],
    rsvp_questions: questions.success ? (questions.data as RsvpQuestion[]) : [],
  };
}

export function validateEvent(values: EventFormValues):
  | { ok: true; data: EventInput }
  | { ok: false; fieldErrors: EventFieldErrors } {
  const fieldErrors: EventFieldErrors = {};
  const parsed = baseSchema.safeParse(values);

  if (!parsed.success) Object.assign(fieldErrors, firstFieldErrors<keyof EventFormValues>(parsed.error));

  const tz = isValidTimeZone(values.timezone) ? values.timezone : "UTC";
  const toUtc = (local: string, key: keyof EventFormValues, required = false) => {
    if (local === "") {
      if (required && !fieldErrors[key]) fieldErrors[key] = "Choose a date and time.";
      return null;
    }
    const d = zonedLocalToUtc(local, tz);
    if (!d && !fieldErrors[key]) fieldErrors[key] = "Enter a valid date and time.";
    return d;
  };

  const startsAt = toUtc(values.starts_at, "starts_at", true);
  const endsAt = toUtc(values.ends_at, "ends_at");
  const deadline = toUtc(values.rsvp_deadline, "rsvp_deadline");

  if (startsAt && endsAt && endsAt < startsAt) fieldErrors.ends_at = "The end must be after the start.";
  if (startsAt && deadline && deadline > startsAt) fieldErrors.rsvp_deadline = "The RSVP deadline must be before the event starts.";

  let maxPlusOnes = 0;
  if (values.allow_plus_ones) {
    const n = Number(values.max_plus_ones);
    if (!/^\d+$/.test(values.max_plus_ones) || n < 1 || n > MAX_PLUS_ONES_LIMIT) {
      fieldErrors.max_plus_ones = `Enter a number from 1 to ${MAX_PLUS_ONES_LIMIT}.`;
    } else {
      maxPlusOnes = n;
    }
  }

  const details = parseDetails(values, fieldErrors);

  if (!parsed.success || Object.keys(fieldErrors).length > 0 || !startsAt) {
    return { ok: false, fieldErrors };
  }

  const d = parsed.data;
  return {
    ok: true,
    data: {
      title: d.title,
      category: d.category,
      description: d.description,
      timezone: d.timezone,
      starts_at: startsAt.toISOString(),
      ends_at: endsAt ? endsAt.toISOString() : null,
      rsvp_deadline: deadline ? deadline.toISOString() : null,
      venue_name: d.venue_name,
      venue_address: d.venue_address,
      capacity: d.capacity,
      allow_plus_ones: d.allow_plus_ones,
      max_plus_ones: maxPlusOnes,
      allow_guest_edits: d.allow_guest_edits,
      require_ticket: d.require_ticket,
      slug: d.slug,
      cover_layout: d.cover_layout as CoverLayout,
      theme_color: d.theme_color,
      title_font: d.title_font as TitleFont,
      preview_show_location: d.preview_show_location,
      dress_code: values.dress_code || null,
      schedule: details.schedule,
      links: details.links,
      rsvp_questions: details.rsvp_questions,
      show_guest_list: values.show_guest_list,
    },
  };
}

/** "Ana & Luis' Wedding!" → "ana-luis-wedding-k3f9xq" (matches the slug check in schema.sql). */
export function makeSlug(title: string) {
  const base = title
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  const suffix = Array.from(bytes, (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");
  return `${base || "event"}-${suffix}`;
}
