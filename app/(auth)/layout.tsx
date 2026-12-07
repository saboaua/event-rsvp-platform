import { Logo } from "@/components/ui";
import { hasSupabaseEnv } from "@/lib/supabase/env";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col bg-canvas">
      <header className="mx-auto w-full max-w-7xl px-6 py-6 lg:px-8">
        <Logo />
      </header>
      <div className="flex flex-1 items-start justify-center px-6 pb-16 pt-6 sm:pt-12">
        <div className="w-full max-w-md">
          {!hasSupabaseEnv() && (
            <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <strong>Setup needed:</strong> accounts need Supabase. Copy <code>.env.example</code> to{" "}
              <code>.env.local</code>, add your project URL and anon key, then restart the server.
            </div>
          )}
          <div className="rounded-[1.75rem] border border-white bg-white p-7 shadow-soft sm:p-9">{children}</div>
        </div>
      </div>
    </main>
  );
}
