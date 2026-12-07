"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { buttonClass } from "./ui";

export function CopyButton({ text, label = "Copy link" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked (e.g. non-HTTPS); the link is still visible to copy by hand.
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={buttonClass("secondary", "sm")}
    >
      {copied ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
      {copied ? "Copied" : label}
    </button>
  );
}
