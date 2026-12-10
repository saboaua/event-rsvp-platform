"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { isMissingSchema } from "@/lib/auth";
import { readParty } from "@/lib/rsvp/form";
import { missingRequired, questionsSchema, readAnswers, type RsvpQuestion } from "@/lib/events/details";
import { sendRsvpConfirmation } from "@/lib/rsvp/email";
import { newLinkToken } from "@/lib/rsvp/tokens";
import { describeRsvpError, type RsvpFormState, type RsvpRecord } from "@/lib/rsvp/types";
import { getSiteUrl } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { firstFieldErrors } from "@/lib/validation";

const schema = z.object({
  status: z.enum(["accepted", "declined"], { error: "Let the host know if you're coming." }),
  first_name: z.string().trim().min(1, "Enter your first name.").max(80),
  last_name: z.string().trim().min(1, "Enter your last name.").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address so we can send your confirmation."),
  phone: z.string().trim().max(40, "That phone number is too long."),
});

async function loadQuestions(slug: string): Promise<RsvpQuestion[]> {
  if (!hasSupabaseEnv()) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.from("events").select("rsvp_questions").eq("slug", slug).eq("status", "published").maybeSingle();
  if (error || !data) return [];
  const parsed = questionsSchema.safeParse((data as { rsvp_questions?: unknown }).rsvp_questions ?? []);
  return parsed.success ? (parsed.data as RsvpQuestion[]) : [];
}

export async function submitRsvp(slug: string, _prev: RsvpFormState, formData: FormData): Promise<RsvpFormState> {
  const raw = {
    status: String(formData.get("status") ?? ""),
    first_name: String(formData.get("first_name") ?? ""),
    last_name: String(formData.get("last_name") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
  };
  // The host's questions come from the database, never from the browser.
  const questions = await loadQuestions(slug);
  const guests = readParty(formData, questions);
  const answers = readAnswers(formData, questions, "q_");
  const values = { ...raw, guests, answers };

  // Bots fill every field, including this hidden one; people never see it.
  if (String(formData.get("website") ?? "") !== "") return { error: "Something went wrong. Please try again.", values };
  if (!hasSupabaseEnv()) return { error: "RSVPs aren't available right now. Please try again later.", values };

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return { error: "Please check the highlighted fields.", fieldErrors: firstFieldErrors(parsed.error), values };
  }
  const party = parsed.data.status === "accepted" ? guests : [];
  if (party.some((g) => !g.first_name)) {
    return { error: "Please check the highlighted fields.", fieldErrors: { guests: "Enter a first name for each guest." }, values };
  }
  if (parsed.data.status === "accepted") {
    const answerErrors: Record<string, string> = {};
    for (const id of missingRequired(questions, answers, false).concat(missingRequired(questions, answers, true))) answerErrors[`q_${id}`] = "Please answer this.";
    party.forEach((g, i) => {
      for (const id of missingRequired(questions, g.answers ?? {}, true)) answerErrors[`guest_q_${i}_${id}`] = "Please answer this.";
    });
    if (Object.keys(answerErrors).length) return { error: "Please answer the highlighted questions.", answerErrors, values };
  }

  const supabase = await createClient();
  const token = newLinkToken();
  const { error } = await supabase.rpc("submit_rsvp", {
    p_slug: slug,
    p_link_token: token,
    p_status: parsed.data.status,
    p_first_name: parsed.data.first_name,
    p_last_name: parsed.data.last_name,
    p_email: parsed.data.email,
    p_phone: parsed.data.phone || null,
    p_participants: questions.length ? party : party.map(({ first_name, last_name }) => ({ first_name, last_name })),
    // Only sent when the event has questions, so this also works before migration 006 has been run.
    ...(questions.length ? { p_answers: answers } : {}),
  });

  if (error) {
    if (isMissingSchema(error) || error.code === "PGRST202") {
      console.error("submit_rsvp missing: run supabase/migrations/003_public_rsvp.sql", error.message);
      return { error: "RSVPs aren't open for this event yet. Please try again later.", values };
    }
    return { error: describeRsvpError(error.message), values };
  }

  // The RSVP is saved; the email is a bonus and never blocks the guest.
  let emailed = false;
  const { data: rsvp } = await supabase.rpc("get_rsvp", { p_link_token: token });
  if (rsvp) {
    const siteUrl = await getSiteUrl();
    const result = await sendRsvpConfirmation(rsvp as RsvpRecord, `${siteUrl}/r/${token}`, siteUrl, "new");
    emailed = result.sent;
  }

  redirect(`/r/${token}?new=1&emailed=${emailed ? 1 : 0}`);
}
