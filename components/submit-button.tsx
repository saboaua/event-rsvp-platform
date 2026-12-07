"use client";

import { Loader2 } from "lucide-react";
import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";
import { buttonClass } from "./ui";

export function SubmitButton({
  children,
  pendingText,
  variant = "primary",
  name,
  value,
  className = "",
}: {
  children: ReactNode;
  pendingText?: string;
  variant?: "primary" | "secondary" | "danger";
  name?: string;
  value?: string;
  className?: string;
}) {
  const { pending, data } = useFormStatus();
  // When a form has several submit buttons, only show the spinner on the one that was pressed.
  const isThisButton = !name || !data || data.get(name) === value;

  return (
    <button type="submit" name={name} value={value} disabled={pending} className={buttonClass(variant, "md", className)}>
      {pending && isThisButton ? (
        <>
          <Loader2 size={16} className="animate-spin" /> {pendingText ?? children}
        </>
      ) : (
        children
      )}
    </button>
  );
}
