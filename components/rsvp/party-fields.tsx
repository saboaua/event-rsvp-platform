"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { inputClass } from "@/components/ui";
import type { PartyMember } from "@/lib/rsvp/types";

/** Named plus-ones: one row per guest, up to `max`. Inputs are named guest_first_N / guest_last_N. */
export function PartyFields({ max, initial, error }: { max: number; initial: PartyMember[]; error?: string }) {
  // Stable ids so removing a middle row keeps the right text in the right row.
  const [rows, setRows] = useState(() => initial.map((g, i) => ({ id: i, ...g })));
  const [nextId, setNextId] = useState(initial.length);

  return (
    <fieldset>
      <legend className="text-sm font-medium text-ink">
        Bringing someone? <span className="font-normal text-muted">Up to {max}</span>
      </legend>
      <div className="mt-2 space-y-2">
        {rows.map((row, i) => (
          <div key={row.id} className="flex items-center gap-2">
            <input
              name={`guest_first_${i}`}
              defaultValue={row.first_name}
              placeholder="First name"
              aria-label={`Guest ${i + 1} first name`}
              autoComplete="off"
              className={inputClass}
            />
            <input
              name={`guest_last_${i}`}
              defaultValue={row.last_name}
              placeholder="Last name"
              aria-label={`Guest ${i + 1} last name`}
              autoComplete="off"
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => setRows((r) => r.filter((x) => x.id !== row.id))}
              aria-label={`Remove guest ${i + 1}`}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-slate-100 hover:text-ink"
            >
              <X size={18} />
            </button>
          </div>
        ))}
      </div>
      {rows.length < max && (
        <button
          type="button"
          onClick={() => {
            setRows((r) => [...r, { id: nextId, first_name: "", last_name: "" }]);
            setNextId((n) => n + 1);
          }}
          className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 text-sm font-medium text-ink transition hover:border-slate-400 hover:bg-slate-50"
        >
          <Plus size={16} /> Add a guest
        </button>
      )}
      {error && <p className="mt-1.5 text-xs font-medium text-red-600">{error}</p>}
    </fieldset>
  );
}
