// Supabase settings can arrive under different names depending on how the project
// was connected (manual .env.local, the Supabase ↔ Vercel integration, new
// "publishable" keys or legacy "anon" keys). Accept all of them.
//
// Only call these on the server (Server Components, Server Actions, route handlers,
// middleware), where every variable is read at request time.

const URL_VARS = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_URL"] as const;
const KEY_VARS = [
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_ANON_KEY",
] as const;

function firstSet(names: readonly string[]) {
  for (const name of names) {
    const value = process.env[name]?.trim();
    if (value) return value;
  }
  return undefined;
}

export function hasSupabaseEnv() {
  return Boolean(firstSet(URL_VARS) && firstSet(KEY_VARS));
}

/** Which required settings are missing, for the setup banner. Never includes values. */
export function missingSupabaseEnv() {
  const missing: string[] = [];
  if (!firstSet(URL_VARS)) missing.push("project URL (NEXT_PUBLIC_SUPABASE_URL)");
  if (!firstSet(KEY_VARS)) missing.push("public key (NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY or NEXT_PUBLIC_SUPABASE_ANON_KEY)");
  return missing;
}

export function getSupabaseEnv() {
  const url = firstSet(URL_VARS);
  const anonKey = firstSet(KEY_VARS);

  if (!url || !anonKey) {
    throw new Error(`Supabase is not configured. Missing: ${missingSupabaseEnv().join(", ")}. See .env.example.`);
  }

  return { url, anonKey };
}
