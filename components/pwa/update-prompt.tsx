"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { RefreshCw, X } from "lucide-react";

const MY_BUILD = process.env.NEXT_PUBLIC_BUILD_ID ?? "";
const CHECK_EVERY_MS = 5 * 60 * 1000;
const MIN_GAP_MS = 30 * 1000; // focus + visibility can fire together; don't check twice

// Guests on an invite or confirmation page don't think of Gather as an app: no popup there.
const GUEST_PAGES = /^\/(e|r)\//;

async function liveBuild(): Promise<string | null> {
  try {
    const res = await fetch("/api/version", { cache: "no-store" });
    if (!res.ok) return null;
    const { build } = (await res.json()) as { build?: string };
    return build || null;
  } catch {
    return null; // offline: try again later
  }
}

/** Shows "Gather was updated" when a newer version is live, with a button to refresh. Never reloads by itself. */
export function UpdatePrompt() {
  const pathname = usePathname();
  const [newBuild, setNewBuild] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState<string | null>(null);
  const [reloading, setReloading] = useState(false);
  const lastCheck = useRef(0);

  useEffect(() => {
    if (!MY_BUILD || process.env.NODE_ENV !== "production") return;

    const check = async () => {
      if (document.visibilityState !== "visible" || Date.now() - lastCheck.current < MIN_GAP_MS) return;
      lastCheck.current = Date.now();
      const live = await liveBuild();
      if (live && live !== MY_BUILD) setNewBuild(live);
    };

    const timer = setInterval(check, CHECK_EVERY_MS);
    // Phones mostly "come back" to an installed app rather than open it fresh.
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    window.addEventListener("online", check);
    const first = setTimeout(check, 5000);
    return () => {
      clearInterval(timer);
      clearTimeout(first);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
      window.removeEventListener("online", check);
    };
  }, []);

  async function refresh() {
    setReloading(true);
    try {
      // Pick up a newer service worker too, if there is one.
      const reg = await navigator.serviceWorker?.getRegistration();
      await reg?.update();
    } catch {
      // Not important: the reload below still loads the new pages.
    }
    window.location.reload();
  }

  if (!newBuild || dismissed === newBuild || GUEST_PAGES.test(pathname)) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-sheet-down fixed inset-x-3 top-[calc(0.75rem+env(safe-area-inset-top))] z-[60] mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-ink p-3 pl-4 text-white shadow-[0_20px_60px_rgba(23,32,51,0.35)] print:hidden"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10">
        <RefreshCw size={17} className={reloading ? "animate-spin" : ""} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">Gather was updated</p>
        <p className="text-xs text-slate-300">Refresh to get the newest version.</p>
      </div>
      <button
        type="button"
        onClick={refresh}
        disabled={reloading}
        className="min-h-10 shrink-0 rounded-full bg-white px-4 text-sm font-semibold text-ink transition hover:bg-slate-100 disabled:opacity-70"
      >
        {reloading ? "Refreshing…" : "Refresh"}
      </button>
      <button
        type="button"
        onClick={() => setDismissed(newBuild)}
        aria-label="Later"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10"
      >
        <X size={17} />
      </button>
    </div>
  );
}
