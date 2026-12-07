import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Returns the signed-in user and a Supabase client, or sends the visitor to the log-in page. */
export async function requireUser(next = "/dashboard") {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return { supabase, user };
}

/** Turns common Supabase/Postgres errors into a message an organizer can act on. */
export function describeDbError(error: { code?: string; message: string }) {
  if (error.code === "42P01" || error.code === "PGRST205" || /relation .* does not exist|could not find the table/i.test(error.message)) {
    return "The database is not set up yet. Run supabase/schema.sql in the Supabase SQL Editor, then try again.";
  }
  if (error.code === "23503") {
    return "Your account profile is missing. Run supabase/schema.sql (it creates profiles for existing users), then try again.";
  }
  if (error.code === "42501") {
    return "You don't have permission to do that for this event.";
  }
  return `Something went wrong saving your event: ${error.message}`;
}
