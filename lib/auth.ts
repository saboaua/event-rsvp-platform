import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * The signed-in user for this request. Wrapped in React `cache` so the layout and the
 * page share one Supabase call instead of each making their own round-trip.
 */
const getSessionUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
});

/** Returns the signed-in user and a Supabase client, or sends the visitor to the log-in page. */
export async function requireUser(next = "/dashboard") {
  const { supabase, user } = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return { supabase, user };
}

/** Display name: profile name, then sign-up name, then the part of the email before "@". */
export function displayName(user: { email?: string; user_metadata?: Record<string, unknown> }, profileName?: string | null) {
  const meta = user.user_metadata?.full_name;
  return profileName || (typeof meta === "string" && meta) || user.email?.split("@")[0] || "there";
}

/** True when a Supabase error means the table/column doesn't exist yet (schema not run). */
export function isMissingSchema(error: { code?: string; message: string } | null | undefined) {
  if (!error) return false;
  return (
    error.code === "42P01" ||
    error.code === "42703" ||
    error.code === "PGRST205" ||
    error.code === "PGRST204" ||
    error.code === "PGRST202" ||
    /relation .* does not exist|could not find the table|schema cache/i.test(error.message)
  );
}

/** Turns common Supabase/Postgres errors into a message an organizer can act on. */
export function describeDbError(error: { code?: string; message: string }) {
  if (isMissingSchema(error)) {
    return "The database is missing an update. In the Supabase SQL Editor, run supabase/schema.sql and then each file in supabase/migrations/ in order, then try again.";
  }
  if (error.code === "23503") {
    return "Your account profile is missing. Run supabase/schema.sql (it creates profiles for existing users), then try again.";
  }
  if (error.message.includes("EVENT_HIDDEN")) {
    return "Gather has hidden this event, so it can't be published. Contact Gather support if you think this is a mistake.";
  }
  if (error.code === "42501") {
    return "You don't have permission to do that for this event.";
  }
  return `Something went wrong: ${error.message}`;
}
