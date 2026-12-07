"use server";

import { redirect } from "next/navigation";
import { readParty } from "@/lib/rsvp/form";
import { sendRsvpConfirmation } from "@/lib/rsvp/email";
import { isLinkTokenShape } from "@/lib/rsvp/tokens";
import { describeRsvpError, type RsvpFormState, type RsvpRecord } from "@/lib/rsvp/types";
import { getSiteUrl } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";

export async function updateRsvp(token: string, _prev: RsvpFormState, formData: FormData): Promise<RsvpFormState> {
  const status = String(formData.get("status") ?? "");
  const guests = readParty(formData);
  const values = { status, guests };

  if (!isLinkTokenShape(token)) return { error: "This link isn't valid.", values };
  if (status !== "accepted" && status !== "declined") {
    return { fieldErrors: { status: "Choose whether you're going." }, values };
  }
  const party = status === "accepted" ? guests : [];
  if (party.some((g) => !g.first_name)) {
    return { fieldErrors: { guests: "Enter a first name for each guest." }, values };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_rsvp", { p_link_token: token, p_status: status, p_participants: party });
  if (error) return { error: describeRsvpError(error.message), values };

  let emailed = false;
  const { data: rsvp } = await supabase.rpc("get_rsvp", { p_link_token: token });
  if (rsvp) {
    const siteUrl = await getSiteUrl();
    emailed = (await sendRsvpConfirmation(rsvp as RsvpRecord, `${siteUrl}/r/${token}`, siteUrl, "updated")).sent;
  }
  redirect(`/r/${token}?updated=1&emailed=${emailed ? 1 : 0}`);
}
