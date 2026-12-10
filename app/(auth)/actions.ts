"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { getSiteUrl, safeNextPath } from "@/lib/site-url";
import { firstFieldErrors } from "@/lib/validation";

export type AuthState = {
  error?: string;
  message?: string;
  fieldErrors?: Partial<Record<"fullName" | "email" | "password", string>>;
  values?: { fullName?: string; email?: string };
};

const NOT_CONFIGURED =
  "Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY), then restart or redeploy.";

const signUpSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name.").max(100, "Name is too long."),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Use at least 8 characters.")
    .max(72, "Use at most 72 characters."),
});

const logInSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const raw = {
    fullName: String(formData.get("fullName") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  };
  const values = { fullName: raw.fullName, email: raw.email };

  if (!hasSupabaseEnv()) return { error: NOT_CONFIGURED, values };

  const parsed = signUpSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: firstFieldErrors<"fullName" | "email" | "password">(parsed.error), values };

  const supabase = await createClient();
  const siteUrl = await getSiteUrl();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${siteUrl}/auth/callback?next=/welcome`,
    },
  });

  if (error) {
    if (/already registered|already exists/i.test(error.message)) {
      return { error: "An account with this email already exists. Log in instead.", values };
    }
    return { error: error.message, values };
  }

  // Email confirmation turned off in Supabase: the user is signed in right away.
  if (data.session) redirect("/welcome");

  // Supabase hides whether an email is already taken when confirmation is on;
  // an existing user comes back with no identities.
  if (data.user && data.user.identities?.length === 0) {
    return { error: "An account with this email already exists. Log in instead.", values };
  }

  return {
    message: `We sent a confirmation link to ${parsed.data.email}. Open it to activate your account, then log in.`,
    values,
  };
}

export async function logIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const raw = {
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  };
  const values = { email: raw.email };
  const next = safeNextPath(formData.get("next"));

  if (!hasSupabaseEnv()) return { error: NOT_CONFIGURED, values };

  const parsed = logInSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: firstFieldErrors<"fullName" | "email" | "password">(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    if (/email not confirmed/i.test(error.message)) {
      return { error: "Please confirm your email first. Check your inbox for the confirmation link.", values };
    }
    if (/banned/i.test(error.message) || (error as { code?: string }).code === "user_banned") {
      return { error: "This account has been disabled. Contact Gather support if you think this is a mistake.", values };
    }
    if (/invalid login credentials/i.test(error.message)) {
      return { error: "Incorrect email or password.", values };
    }
    return { error: error.message, values };
  }

  redirect(next);
}

export async function logOut() {
  if (hasSupabaseEnv()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}
