"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Keeps server data (like the notification badge) fresh: refreshes when the app comes back
 * to the foreground — important for home-screen apps that stay open for days — and every
 * couple of minutes while visible.
 */
export function RefreshOnFocus({ intervalMs = 120_000 }: { intervalMs?: number }) {
  const router = useRouter();

  useEffect(() => {
    let last = Date.now();
    const refresh = () => {
      if (document.visibilityState !== "visible" || Date.now() - last < 15_000) return;
      last = Date.now();
      router.refresh();
    };
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    const timer = setInterval(refresh, intervalMs);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
      clearInterval(timer);
    };
  }, [router, intervalMs]);

  return null;
}
