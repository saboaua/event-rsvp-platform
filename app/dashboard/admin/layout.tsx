import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { isSiteAdmin } from "@/lib/admin";
import { AdminTabs } from "./tabs";

export const metadata: Metadata = { title: "Admin — Gather", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { supabase } = await requireUser("/dashboard/admin");
  // Not an admin: the page simply doesn't exist for them.
  if (!(await isSiteAdmin(supabase))) notFound();

  return (
    <div>
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-white">
          <ShieldCheck size={20} />
        </span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Gather admin</h1>
          <p className="text-sm text-muted">Every account and event on Gather.</p>
        </div>
      </div>
      <AdminTabs />
      <div className="mt-6">{children}</div>
    </div>
  );
}
