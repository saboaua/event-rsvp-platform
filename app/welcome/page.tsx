import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarPlus, QrCode, Users } from "lucide-react";
import { Logo, buttonClass } from "@/components/ui";
import { displayName, requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Welcome — Gather" };

const steps = [
  { Icon: CalendarPlus, title: "Create an event", text: "Add the date, place and how many guests can come." },
  { Icon: QrCode, title: "Share the link or QR code", text: "Send it on WhatsApp, by email or print it on invitations." },
  { Icon: Users, title: "Watch the RSVPs come in", text: "See who's coming, and get notified as guests respond." },
];

export default async function WelcomePage() {
  const { supabase, user } = await requireUser("/welcome");
  const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
  const firstName = displayName(user, profile?.full_name).split(" ")[0];

  return (
    <main className="flex min-h-dvh flex-col bg-gradient-to-b from-blue-50 via-canvas to-canvas px-6 pb-[calc(1.5rem+var(--safe-bottom))] pt-[calc(1.5rem+var(--safe-top))]">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
        <Logo href="/dashboard" />

        <div className="flex flex-1 flex-col justify-center py-10">
          <span className="animate-pop-in flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600 text-3xl shadow-lg shadow-blue-200" aria-hidden>
            👋
          </span>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Welcome, {firstName}!</h1>
          <p className="mt-3 text-base leading-7 text-muted">Your account is ready. Here&apos;s how Gather works:</p>

          <ol className="mt-8 space-y-5">
            {steps.map(({ Icon, title, text }, i) => (
              <li key={title} className="flex gap-4">
                <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm">
                  <Icon size={20} />
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[10px] font-bold text-white">
                    {i + 1}
                  </span>
                </span>
                <div>
                  <p className="font-semibold text-ink">{title}</p>
                  <p className="mt-0.5 text-sm leading-6 text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="flex flex-col gap-3">
          <Link href="/dashboard/events/new" className={buttonClass("primary", "lg", "w-full")}>
            Create my first event <ArrowRight size={17} />
          </Link>
          <Link href="/dashboard" className={buttonClass("ghost", "lg", "w-full text-muted")}>
            I&apos;ll explore first
          </Link>
        </div>
      </div>
    </main>
  );
}
