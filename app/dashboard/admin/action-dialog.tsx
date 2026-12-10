"use client";

import { useActionState, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Alert, buttonClass, inputClass } from "@/components/ui";
import type { AdminActionState } from "./actions";

type Props = {
  /** The button that opens the dialog. */
  trigger: ReactNode;
  triggerVariant?: "secondary" | "danger" | "ghost";
  title: string;
  description: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  action: (prev: AdminActionState, formData: FormData) => Promise<AdminActionState>;
  /** Shows a reason box (saved in the admin log). */
  askReason?: boolean;
  /** Shows a checkbox, e.g. "Also hide their events". */
  checkbox?: { name: string; label: string };
  /** The person must type this text to confirm, e.g. the event name. */
  typeToConfirm?: string;
};

/** A confirm dialog for one admin action. Closes itself when the action succeeds. */
export function ActionDialog({ trigger, triggerVariant = "secondary", title, description, confirmLabel, danger, action, askReason, checkbox, typeToConfirm }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [open, setOpen] = useState(0); // a new key each time, so the form starts empty
  const [typed, setTyped] = useState("");

  return (
    <>
      <button
        type="button"
        className={buttonClass(triggerVariant, "sm")}
        onClick={() => {
          setOpen((n) => n + 1);
          setTyped("");
          ref.current?.showModal();
        }}
      >
        {trigger}
      </button>
      <dialog
        ref={ref}
        aria-labelledby={`${id}-title`}
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-3xl p-0 shadow-2xl backdrop:bg-slate-900/40"
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close(); // tap outside
        }}
      >
        <DialogForm
          key={open}
          id={id}
          title={title}
          description={description}
          confirmLabel={confirmLabel}
          danger={danger}
          action={action}
          askReason={askReason}
          checkbox={checkbox}
          typeToConfirm={typeToConfirm}
          typed={typed}
          setTyped={setTyped}
          close={() => ref.current?.close()}
        />
      </dialog>
    </>
  );
}

function DialogForm({
  id,
  title,
  description,
  confirmLabel,
  danger,
  action,
  askReason,
  checkbox,
  typeToConfirm,
  typed,
  setTyped,
  close,
}: Omit<Props, "trigger" | "triggerVariant"> & { id: string; typed: string; setTyped: (v: string) => void; close: () => void }) {
  const [state, formAction, pending] = useActionState<AdminActionState, FormData>(action, {});

  useEffect(() => {
    if (state.ok) close();
  }, [state, close]);

  const blocked = typeToConfirm !== undefined && typed.trim() !== typeToConfirm.trim();

  return (
    <form action={formAction} className="space-y-4 p-6">
      <h2 id={`${id}-title`} className="text-lg font-semibold text-ink">
        {title}
      </h2>
      <div className="text-sm leading-6 text-muted">{description}</div>

      {askReason && (
        <div>
          <label htmlFor={`${id}-reason`} className="mb-1.5 block text-sm font-medium text-ink">
            Reason <span className="font-normal text-muted">(saved in the admin log)</span>
          </label>
          <textarea id={`${id}-reason`} name="reason" rows={2} maxLength={300} className={inputClass} placeholder="For example: spam, reported by a guest" />
        </div>
      )}

      {checkbox && (
        <label className="flex items-start gap-3 text-sm text-ink">
          <input type="checkbox" name={checkbox.name} defaultChecked className="mt-0.5 h-5 w-5 rounded border-slate-300 accent-brand-600" />
          {checkbox.label}
        </label>
      )}

      {typeToConfirm !== undefined && (
        <div>
          <label htmlFor={`${id}-confirm`} className="mb-1.5 block text-sm font-medium text-ink">
            Type <span className="font-semibold">{typeToConfirm}</span> to confirm
          </label>
          <input id={`${id}-confirm`} name="confirm" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" className={inputClass} />
        </div>
      )}

      {state.error && <Alert>{state.error}</Alert>}

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
        <button type="button" onClick={close} className={buttonClass("secondary")}>
          Cancel
        </button>
        <button type="submit" disabled={pending || blocked} className={buttonClass(danger ? "danger" : "dark", "md", danger ? "!bg-red-600 !text-white hover:!bg-red-700 !border-red-600" : "")}>
          {pending ? "Working…" : confirmLabel}
        </button>
      </div>
    </form>
  );
}
