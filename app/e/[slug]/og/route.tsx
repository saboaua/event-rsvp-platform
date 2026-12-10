import { ImageResponse } from "next/og";
import { formatEventDate, formatTimeRange } from "@/lib/events/datetime";
import { readableAccent } from "@/lib/events/design";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";

// Link-preview picture (1200×630) for invites without an uploaded picture:
// the host's color, the event name and the date. WhatsApp, iMessage and Facebook show it.
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!hasSupabaseEnv() || !/^[a-z0-9-]{1,80}$/.test(slug)) return new Response("Not found", { status: 404 });

  const supabase = await createClient();
  const { data: event } = await supabase
    .from("events")
    .select("title, starts_at, ends_at, timezone")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (!event) return new Response("Not found", { status: 404 });
  const { data: design } = await supabase.from("events").select("theme_color").eq("slug", slug).maybeSingle();

  const accent = readableAccent((design as { theme_color?: string | null } | null)?.theme_color);
  const when = `${formatEventDate(event.starts_at, event.timezone)} · ${formatTimeRange(event.starts_at, event.ends_at, event.timezone)}`;
  const title = event.title.length > 70 ? `${event.title.slice(0, 68)}…` : event.title;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          color: "white",
          background: `linear-gradient(135deg, ${accent} 0%, #0b1020 140%)`,
        }}
      >
        <div style={{ display: "flex", fontSize: 30, letterSpacing: 6, textTransform: "uppercase", opacity: 0.85 }}>You&apos;re invited</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: title.length > 40 ? 68 : 84, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>{title}</div>
          <div style={{ marginTop: 28, fontSize: 34, opacity: 0.9 }}>{when}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", fontSize: 28, opacity: 0.85 }}>Tap to RSVP</div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400" },
    }
  );
}
