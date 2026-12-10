import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";

/**
 * Logs out an account that a Gather admin disabled. Pages can't clear the login
 * cookie themselves, so the dashboard sends disabled accounts here.
 * Only signs out if the account really is disabled, so a link to it can't log anyone else out.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.search = "";
  if (!hasSupabaseEnv()) {
    url.pathname = "/";
    return NextResponse.redirect(url);
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase.from("profiles").select("disabled_at").eq("id", user.id).maybeSingle()
    : { data: null };

  if (user && profile?.disabled_at) {
    await supabase.auth.signOut();
    url.pathname = "/login";
    url.searchParams.set("error", "disabled");
  } else {
    url.pathname = user ? "/dashboard" : "/login";
  }
  return NextResponse.redirect(url);
}
