import Link from "next/link";
import { Search } from "lucide-react";
import type { ReactNode } from "react";
import { Alert, inputClass } from "@/components/ui";

const DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/Aruba" });
const DATE_TIME = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Aruba" });

export const fmtDate = (iso: string | null | undefined) => (iso ? DATE.format(new Date(iso)) : "—");
export const fmtDateTime = (iso: string | null | undefined) => (iso ? DATE_TIME.format(new Date(iso)) : "—");

export function Badge({ tone = "slate", children }: { tone?: "slate" | "green" | "red" | "amber" | "blue"; children: ReactNode }) {
  const tones = {
    slate: "bg-slate-100 text-slate-700",
    green: "bg-emerald-50 text-emerald-700",
    red: "bg-red-50 text-red-700",
    amber: "bg-amber-50 text-amber-800",
    blue: "bg-blue-50 text-brand-700",
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function MissingMigration() {
  return (
    <Alert tone="info">
      The admin area needs a database update. In the Supabase SQL Editor, run <code>supabase/migrations/007_site_admin.sql</code>.
    </Alert>
  );
}

/** A GET search box: keeps the other query parameters. */
export function SearchBox({ q, placeholder, hidden }: { q: string; placeholder: string; hidden?: Record<string, string> }) {
  return (
    <form role="search" className="relative w-full sm:max-w-sm">
      <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
      <input type="search" name="q" defaultValue={q} placeholder={placeholder} aria-label={placeholder} className={`${inputClass} pl-10`} />
      {Object.entries(hidden ?? {}).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
    </form>
  );
}

export function Pager({ page, total, pageSize, href }: { page: number; total: number; pageSize: number; href: (page: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const link = "flex min-h-10 items-center rounded-full border border-slate-200 bg-white px-4 text-sm font-medium text-ink hover:border-slate-300";
  return (
    <nav aria-label="Pages" className="mt-5 flex items-center justify-between gap-3 text-sm text-muted">
      {page > 1 ? <Link href={href(page - 1)} className={link}>Previous</Link> : <span />}
      <span>
        Page {page} of {pages}
      </span>
      {page < pages ? <Link href={href(page + 1)} className={link}>Next</Link> : <span />}
    </nav>
  );
}
