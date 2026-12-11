import type { Metadata } from "next";
import { LogInForm } from "./login-form";
import { safeNextPath } from "@/lib/site-url";

export const metadata: Metadata = { title: "Log in — Gather" };

const errorMessages: Record<string, string> = {
  link_expired:
    "That email link has expired or was already used. If you already confirmed your email, just log in below. Otherwise, sign up again to get a new link.",
  disabled: "This account has been disabled. Contact Gather support if you think this is a mistake.",
  confirm_failed: "That confirmation link is invalid or has expired. Log in to request a new one, or sign up again.",
};

export default async function LogInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; confirmed?: string }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  const notice = params.error ? errorMessages[params.error] ?? "Something went wrong. Please try again." : undefined;

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Welcome back</h1>
      <p className="mt-2 text-sm text-muted">Log in to manage your events and guest lists.</p>
      <div className="mt-7">
        <LogInForm next={next} notice={notice} />
      </div>
    </>
  );
}
