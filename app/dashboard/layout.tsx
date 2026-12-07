import { LogOut } from "lucide-react";
import { logOut } from "@/app/(auth)/actions";
import { Logo } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await requireUser();
  const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
  const name = profile?.full_name || (user.user_metadata?.full_name as string | undefined) || user.email;

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-slate-200/70 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4 lg:px-8">
          <Logo href="/dashboard" />
          <div className="flex items-center gap-4">
            <span className="hidden max-w-[16rem] truncate text-sm text-muted sm:block">{name}</span>
            <form action={logOut}>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-2 text-sm font-medium text-ink transition hover:border-slate-300"
              >
                <LogOut size={15} /> Log out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-10 lg:px-8">{children}</main>
    </div>
  );
}
