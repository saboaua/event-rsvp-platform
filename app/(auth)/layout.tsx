import { Logo } from "@/components/ui";
import { missingSupabaseEnv } from "@/lib/supabase/env";

// Read the Supabase settings on every request rather than freezing them in at build time,
// so adding them in Vercel takes effect without a stale "setup needed" page.
export const dynamic = "force-dynamic";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const missing = missingSupabaseEnv();

  return (
    <main className="flex min-h-dvh flex-col bg-canvas pb-[var(--safe-bottom)]">
      <header className="mx-auto w-full max-w-7xl px-6 pb-6 pt-[calc(1.5rem+var(--safe-top))] lg:px-8">
        <Logo />
      </header>
      <div className="flex flex-1 items-start justify-center px-6 pb-16 pt-6 sm:pt-12">
        <div className="w-full max-w-md">
          {missing.length > 0 && (
            <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
              <strong>Setup needed:</strong> the app can&apos;t find your Supabase {missing.join(" and ")}.
              <span className="mt-1 block text-xs">
                Locally: add it to <code>.env.local</code> and restart <code>npm run dev</code>. On Vercel: add it under
                Settings → Environment Variables, then redeploy.
              </span>
            </div>
          )}
          <div className="rounded-[1.75rem] border border-white bg-white p-6 shadow-soft sm:p-9">{children}</div>
        </div>
      </div>
    </main>
  );
}
