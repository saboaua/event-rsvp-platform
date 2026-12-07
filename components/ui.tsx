// Server-safe UI building blocks (no hooks). Interactive pieces live in their own "use client" files.
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import type { ReactNode } from "react";

/** 16px text on phones so iOS Safari doesn't zoom into focused fields; 14px from `sm` up. */
export const inputClass =
  "block min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-base text-ink shadow-sm outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100 disabled:bg-slate-50 aria-[invalid=true]:border-red-400 aria-[invalid=true]:focus:ring-red-100 sm:text-sm";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost" | "dark" | "light";
type ButtonSize = "sm" | "md" | "lg";

/** One source of truth for button and button-like link styles. Min 44px tall for touch. */
export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md", extra = "") {
  const base =
    "inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60";
  const sizes: Record<ButtonSize, string> = {
    sm: "min-h-10 px-3.5 text-sm font-medium",
    md: "min-h-11 px-5 text-sm",
    lg: "min-h-12 px-6 text-sm",
  };
  const variants: Record<ButtonVariant, string> = {
    primary: "bg-brand-600 text-white shadow-sm hover:bg-brand-700",
    secondary: "border border-slate-200 bg-white text-ink hover:border-slate-300",
    danger: "border border-red-200 bg-white text-red-700 hover:bg-red-50",
    ghost: "text-ink hover:bg-black/5",
    dark: "bg-ink text-white hover:bg-slate-700",
    light: "bg-white text-ink hover:bg-blue-50",
  };
  return `${base} ${sizes[size]} ${variants[variant]} ${extra}`.trim();
}

export function Logo({ href = "/", size = "md" }: { href?: string; size?: "md" | "lg" }) {
  const box = size === "lg" ? "h-10 w-10" : "h-9 w-9";
  return (
    <Link href={href} className="flex items-center gap-2.5 font-semibold tracking-tight text-ink">
      <span className={`flex ${box} items-center justify-center rounded-xl bg-brand-600 text-white`}>
        <CalendarDays size={size === "lg" ? 21 : 19} />
      </span>
      <span className={size === "lg" ? "text-xl" : "text-lg"}>Gather</span>
    </Link>
  );
}

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
  className = "",
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function Alert({ tone = "error", children }: { tone?: "error" | "success" | "info"; children: ReactNode }) {
  const styles = {
    error: "border-red-200 bg-red-50 text-red-800",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    info: "border-blue-200 bg-blue-50 text-brand-700",
  }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-xl border px-4 py-3 text-sm ${styles}`}>
      {children}
    </div>
  );
}
