import "server-only";
import { esc, sendEmail } from "@/lib/email";
import { formatEventDate, formatTimeRange } from "@/lib/events/datetime";
import type { RsvpRecord } from "./types";

/** Confirmation email: confirmation number, event details and the private link. Works in every mail app (table layout, inline styles). */
export async function sendRsvpConfirmation(rsvp: RsvpRecord, link: string, siteUrl: string, kind: "new" | "updated") {
  const { guest, participants, event } = rsvp;
  const going = guest.status === "accepted";
  const when = `${formatEventDate(event.starts_at, event.timezone)} · ${formatTimeRange(event.starts_at, event.ends_at, event.timezone)}`;
  const where = [event.venue_name, event.venue_address].filter(Boolean).join(", ");
  const party = going
    ? participants.length
      ? `You and ${participants.map((p) => `${p.first_name} ${p.last_name}`.trim()).join(", ")}`
      : "Just you"
    : null;

  const headline = going ? `You're going to ${event.title}` : `Thanks for letting us know`;
  const intro = going
    ? kind === "new"
      ? "Your RSVP is confirmed. We can't wait to see you."
      : "Your RSVP has been updated."
    : `You've told the host you can't make it to ${event.title}.`;
  const ticketLine = going && event.require_ticket ? "Show your QR ticket at the door. You'll find it at the link below." : null;
  const subject = going ? `Confirmed: ${event.title} · ${guest.confirmation_code}` : `RSVP received: ${event.title} · ${guest.confirmation_code}`;

  const row = (label: string, value: string) =>
    `<tr><td style="padding:6px 0;color:#667085;font-size:14px;width:110px;vertical-align:top">${esc(label)}</td><td style="padding:6px 0;color:#172033;font-size:14px">${esc(value)}</td></tr>`;

  const html = `<!doctype html><html><body style="margin:0;background:#f7f8fa;font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f8fa;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="height:6px;background:#2864D7"></td></tr>
<tr><td style="padding:32px 32px 8px">
  <p style="margin:0;color:#2864D7;font-size:12px;font-weight:600;letter-spacing:.14em;text-transform:uppercase">${going ? "RSVP confirmed" : "RSVP received"}</p>
  <h1 style="margin:10px 0 0;color:#172033;font-size:24px;line-height:1.25">${esc(headline)}</h1>
  <p style="margin:10px 0 0;color:#475467;font-size:15px;line-height:1.6">Hi ${esc(guest.first_name)}, ${esc(intro)}</p>
</td></tr>
<tr><td style="padding:20px 32px 0">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f8fa;border-radius:12px"><tr><td style="padding:16px;text-align:center">
    <p style="margin:0;color:#667085;font-size:12px">Confirmation number</p>
    <p style="margin:4px 0 0;color:#172033;font-size:26px;font-weight:700;letter-spacing:.06em;font-family:Menlo,Consolas,monospace">${esc(guest.confirmation_code)}</p>
  </td></tr></table>
</td></tr>
<tr><td style="padding:16px 32px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">
  ${row("Event", event.title)}
  ${row("When", when)}
  ${where ? row("Where", where) : ""}
  ${party ? row("Guests", party) : ""}
</table></td></tr>
${ticketLine ? `<tr><td style="padding:12px 32px 0"><p style="margin:0;padding:12px 14px;background:#EFF6FF;border-radius:10px;color:#214FAE;font-size:14px">${esc(ticketLine)}</p></td></tr>` : ""}
<tr><td style="padding:24px 32px 8px" align="center">
  <a href="${esc(link)}" style="display:inline-block;background:#2864D7;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:13px 26px;border-radius:999px">${going && event.require_ticket ? "View my tickets" : "View my RSVP"}</a>
  <p style="margin:12px 0 0;color:#667085;font-size:12px">${event.allow_guest_edits ? "Plans changed? You can update your RSVP from the same link." : "Keep this email; the link is just for you."}</p>
</td></tr>
<tr><td style="padding:24px 32px 28px;border-top:1px solid #eef0f3">
  <p style="margin:0;color:#98a2b3;font-size:12px;line-height:1.6">Sent by <a href="${esc(siteUrl)}" style="color:#667085">Gather</a> on behalf of the host. Planning your own event? <a href="${esc(siteUrl)}/signup" style="color:#2864D7">Create it free</a>.</p>
</td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    headline,
    "",
    `Hi ${guest.first_name}, ${intro}`,
    "",
    `Confirmation number: ${guest.confirmation_code}`,
    `Event: ${event.title}`,
    `When: ${when}`,
    where ? `Where: ${where}` : null,
    party ? `Guests: ${party}` : null,
    ticketLine,
    "",
    `${going && event.require_ticket ? "Your tickets" : "Your RSVP"}: ${link}`,
  ]
    .filter((l) => l !== null)
    .join("\n");

  return sendEmail({ to: guest.email, subject, html, text });
}
