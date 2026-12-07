import "server-only";

/**
 * Sends email through Resend (https://resend.com) using its REST API, so no extra package is needed.
 * Needs RESEND_API_KEY. EMAIL_FROM sets the sender, e.g. "Gather <rsvp@yourdomain.com>" once your
 * domain is verified in Resend; until then Resend's test sender only delivers to your own address.
 * Without a key, nothing is sent and the RSVP still succeeds.
 */
export type SendResult = { sent: true } | { sent: false; reason: "not_configured" | "failed" };

export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}

export async function sendEmail(msg: { to: string; subject: string; html: string; text: string; replyTo?: string }): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { sent: false, reason: "not_configured" };

  try {
    const res = await fetch(process.env.RESEND_API_URL || "https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "Gather <onboarding@resend.dev>",
        to: [msg.to],
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
        ...(msg.replyTo ? { reply_to: msg.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error("Email send failed", res.status, await res.text().catch(() => ""));
      return { sent: false, reason: "failed" };
    }
    return { sent: true };
  } catch (e) {
    console.error("Email send failed", e);
    return { sent: false, reason: "failed" };
  }
}

/** Escape text that came from a guest or organizer before it goes into email HTML. */
export function esc(value: string | null | undefined) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
