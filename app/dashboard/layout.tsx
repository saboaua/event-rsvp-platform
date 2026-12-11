import Link from "next/link";
import { redirect } from "next/navigation";
import { LogOut, ShieldCheck } from "lucide-react";
import { logOut } from "@/app/(auth)/actions";
import { BottomNav } from "@/components/bottom-nav";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { InstallPrompt } from "@/components/pwa/install-prompt";
import { RefreshOnFocus } from "@/components/refresh-on-focus";
import { Logo } from "@/components/ui";
import { displayName, requireUser } from "@/lib/auth";
import { getNotifications } from "@/lib/notifications";
import { isSiteAdmin } from "@/lib/admin";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await requireUser();
  const [profileRes, feed, admin] = await Promise.all([
    supabase.from("profiles").select("full_name, disabled_at").eq("id", user.id).maybeSingle(),
    getNotifications(supabase, user.id, 15),
    isSiteAdmin(supabase),
  ]);
  // Before migration 007 there's no disabled_at column: fall back to the name only.
  const { data: profile } = profileRes.error
    ? await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle()
    : profileRes;
  if (profile && "disabled_at" in profile && profile.disabled_at) {
    // A disabled account whose session hasn't expired yet: log it out.
    redirect("/auth/disabled");
  }
  const name = displayName(user, profile?.full_name);
  const now = Date.now();

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white pt-[var(--safe-top)] print:hidden">
        {/* Solid background on purpose: backdrop-blur would trap the bell's fixed-position sheet inside the header. */}
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Logo href="/dashboard" />
          <div className="flex items-center gap-1 sm:gap-3">
            <span className="hidden max-w-[14rem] truncate text-sm text-muted md:block">{name}</span>
            {admin && (
              <Link
                href="/dashboard/admin"
                aria-label="Gather admin"
                className="flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-ink transition hover:bg-slate-100"
              >
                <ShieldCheck size={18} /> <span className="hidden sm:inline">Admin</span>
              </Link>
            )}
            <NotificationBell feed={feed} now={now} />
            <form action={logOut}>
              <button
                type="submit"
                aria-label="Log out"
                className="flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-ink transition hover:bg-slate-100 sm:border sm:border-slate-200 sm:px-3.5 sm:hover:border-slate-300 sm:hover:bg-white"
              >
                <LogOut size={17} /> <span className="hidden sm:inline">Log out</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Bottom padding keeps content clear of the phone tab bar. */}
      <main className="mx-auto max-w-6xl px-4 pb-[calc(6rem+var(--safe-bottom))] pt-6 sm:px-6 sm:pb-12 sm:pt-10 lg:px-8 print:p-0">{children}</main>

      <BottomNav unread={feed.unread} />
      <InstallPrompt />
      <RefreshOnFocus />
    </div>
  );
}
