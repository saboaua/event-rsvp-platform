import { loadRsvp } from "@/lib/rsvp/load";
import { getSiteUrl } from "@/lib/site-url";

function icsDate(iso: string) {
  return new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Escape text for iCalendar and fold long lines at 75 characters (RFC 5545). */
function icsText(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, (c) => `\\${c}`);
}
function fold(line: string) {
  const out: string[] = [];
  for (let i = 0; i < line.length; i += 74) out.push((i ? " " : "") + line.slice(i, i + 74));
  return out.join("\r\n");
}

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const rsvp = await loadRsvp(token);
  if (!rsvp || rsvp.guest.status !== "accepted") return new Response("Not found", { status: 404 });

  const { event, guest } = rsvp;
  const siteUrl = await getSiteUrl();
  const end = event.ends_at ?? new Date(new Date(event.starts_at).getTime() + 3 * 60 * 60 * 1000).toISOString();
  const where = [event.venue_name, event.venue_address].filter(Boolean).join(", ");
  const description = `Confirmation number: ${guest.confirmation_code}\nYour RSVP: ${siteUrl}/r/${token}`;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Gather//RSVP//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${guest.id}@gather`,
    `DTSTAMP:${icsDate(new Date().toISOString())}`,
    `DTSTART:${icsDate(event.starts_at)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsText(event.title)}`,
    where ? `LOCATION:${icsText(where)}` : null,
    `DESCRIPTION:${icsText(description)}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT2H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${icsText(event.title)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter((l): l is string => l !== null);

  return new Response(lines.map(fold).join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${event.slug}.ics"`,
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
