"use client";

import { useEffect, useState } from "react";
import { Download, PlusSquare, Share, X } from "lucide-react";
import { buttonClass } from "@/components/ui";

// Chrome/Edge/Samsung fire this event when the app can be installed.
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISS_KEY = "gather:install-dismissed-at";
const SNOOZE_DAYS = 14;
const SHOW_DELAY_MS = 3500;

function storageGet(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function storageSet(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private mode or storage disabled: the popup simply may show again next time.
  }
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos() {
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac, so also check for touch.
  return /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
}

function recentlyDismissed() {
  const at = Number(storageGet(DISMISS_KEY));
  return Boolean(at) && Date.now() - at < SNOOZE_DAYS * 24 * 60 * 60 * 1000;
}

export function InstallPrompt() {
  const [mode, setMode] = useState<"android" | "ios" | null>(null);
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (isStandalone() || recentlyDismissed()) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const showSoon = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setOpen(true), SHOW_DELAY_MS);
    };

    const onBeforeInstall = (e: Event) => {
      e.preventDefault(); // keep the browser's mini-infobar from showing; we show our own popup
      setDeferred(e as BeforeInstallPromptEvent);
      setMode("android");
      showSoon();
    };
    const onInstalled = () => {
      setOpen(false);
      setDeferred(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    if (isIos()) {
      setMode("ios");
      showSoon();
    }

    return () => {
      clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  function dismiss() {
    storageSet(DISMISS_KEY, String(Date.now()));
    setOpen(false);
  }

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    setDeferred(null);
    setOpen(false);
    if (outcome === "dismissed") storageSet(DISMISS_KEY, String(Date.now()));
  }

  if (!open || !mode) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="install-title"
      className="animate-sheet-up fixed inset-x-3 print:hidden bottom-[calc(4.75rem+var(--safe-bottom))] z-50 rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_20px_60px_rgba(23,32,51,0.22)] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[380px]"
    >
      <button
        type="button"
        onClick={dismiss}
        aria-label="Not now"
        className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-muted transition hover:bg-slate-100"
      >
        <X size={18} />
      </button>

      <div className="flex items-start gap-4 pr-8">
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny static icon */}
        <img src="/icons/icon-192.png" alt="" width={48} height={48} className="h-12 w-12 shrink-0 rounded-2xl" />
        <div>
          <h2 id="install-title" className="font-semibold text-ink">
            Add Gather to your home screen
          </h2>
          <p className="mt-1 text-sm leading-5 text-muted">Open your events in one tap, full screen, just like an app.</p>
        </div>
      </div>

      {mode === "android" ? (
        <div className="mt-5 flex gap-2.5">
          <button type="button" onClick={dismiss} className={buttonClass("secondary", "md", "flex-1")}>
            Not now
          </button>
          <button type="button" onClick={install} className={buttonClass("primary", "md", "flex-1")}>
            <Download size={16} /> Install
          </button>
        </div>
      ) : (
        <ol className="mt-5 space-y-2.5 rounded-2xl bg-canvas p-4 text-sm text-ink">
          <li className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-brand-600 shadow-sm">
              <Share size={16} />
            </span>
            <span>
              Tap <strong>Share</strong> in the browser toolbar
            </span>
          </li>
          <li className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-brand-600 shadow-sm">
              <PlusSquare size={16} />
            </span>
            <span>
              Choose <strong>Add to Home Screen</strong>
            </span>
          </li>
        </ol>
      )}
    </div>
  );
}
