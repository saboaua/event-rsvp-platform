"use server";

import { redirect } from "next/navigation";
import { readParty } from "@/lib/rsvp/form";
import { missingRequired, questionsSchema, readAnswers, type RsvpQuestion } from "@/lib/events/details";
import { sendRsvpConfirmation } from "@/lib/rsvp/email";
import { isLinkTokenShape } from "@/lib/rsvp/tokens";
import { describeRsvpError, type RsvpFormState, type RsvpRecord } from "@/lib/rsvp/types";
import { getSiteUrl } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";

export async function updateRsvp(token: string, _prev: RsvpFormState, formData: FormData): Promise<RsvpFormState> {
  if (!isLinkTokenShape(token)) return { error: "This link isn't valid." };
  const supabase = await createClient();
  // The host's questions come from the database, never from the browser.
  const { data: current } = await supabase.rpc("get_rsvp", { p_link_token: token });
  const parsedQs = questionsSchema.safeParse((current as RsvpRecord | null)?.event?.rsvp_questions ?? []);
  const questions = (parsedQs.success ? parsedQs.data : []) as RsvpQuestion[];

  const status = String(formData.get("status") ?? "");
  const guests = readParty(formData, questions);
  const answers = readAnswers(formData, questions, "q_");
  const values = { status, guests, answers };

  if (status !== "accepted" && status !== "declined") {
    return { fieldErrors: { status: "Choose whether you're going." }, values };
  }
  const party = status === "accepted" ? guests : [];
  if (party.some((g) => !g.first_name)) {
    return { fieldErrors: { guests: "Enter a first name for each guest." }, values };
  }
  if (status === "accepted") {
    const answerErrors: Record<string, string> = {};
    for (const id of missingRequired(questions, answers, false).concat(missingRequired(questions, answers, true))) answerErrors[`q_${id}`] = "Please answer this.";
    party.forEach((g, i) => {
      for (const id of missingRequired(questions, g.answers ?? {}, true)) answerErrors[`guest_q_${i}_${id}`] = "Please answer this.";
    });
    if (Object.keys(answerErrors).length) return { error: "Please answer the highlighted questions.", answerErrors, values };
  }

  const { error } = await supabase.rpc("update_rsvp", {
    p_link_token: token,
    p_status: status,
    p_participants: questions.length ? party : party.map(({ first_name, last_name }) => ({ first_name, last_name })),
    ...(questions.length ? { p_answers: answers } : {}),
  });
  if (error) return { error: describeRsvpError(error.message), values };

  let emailed = false;
  const { data: rsvp } = await supabase.rpc("get_rsvp", { p_link_token: token });
  if (rsvp) {
    const siteUrl = await getSiteUrl();
    emailed = (await sendRsvpConfirmation(rsvp as RsvpRecord, `${siteUrl}/r/${token}`, siteUrl, "updated")).sent;
  }
  redirect(`/r/${token}?updated=1&emailed=${emailed ? 1 : 0}`);
}
