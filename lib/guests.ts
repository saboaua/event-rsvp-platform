import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isMissingSchema } from "@/lib/auth";

export type GuestStatus = "accepted" | "declined" | "pending";

export type GuestRow = {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  status: GuestStatus;
  responded_at: string | null;
  created_at: string;
  confirmation_code: string | null;
  plus_ones: { id: string; first_name: string; last_name: string }[];
  checked_in: boolean;
};

export type GuestSummary = {
  coming: number; // people: accepted guests + their plus-ones
  acceptedRsvps: number;
  plusOnes: number;
  declined: number;
  pending: number;
};

const BASE = "id, first_name, last_name, email, phone, status, responded_at, created_at, guest_participants(id, first_name, last_name, created_at), check_ins(id)";

/** Every guest of an event with plus-ones and check-in state. RLS limits this to the event team. */
export async function getGuestList(supabase: SupabaseClient, eventId: string) {
  const withCode = await supabase.from("guests").select(`${BASE}, confirmation_code`).eq("event_id", eventId);
  // confirmation_code arrives with migration 003; the list still works before that.
  const res =
    withCode.error && isMissingSchema(withCode.error)
      ? await supabase.from("guests").select(BASE).eq("event_id", eventId)
      : withCode;
  if (res.error) return { guests: [] as GuestRow[], error: res.error };

  type Raw = Omit<GuestRow, "plus_ones" | "checked_in" | "confirmation_code"> & {
    confirmation_code?: string | null;
    guest_participants: { id: string; first_name: string; last_name: string; created_at: string }[] | null;
    check_ins: { id: string }[] | null;
  };
  const guests: GuestRow[] = (res.data as unknown as Raw[]).map((g) => ({
    id: g.id,
    first_name: g.first_name,
    last_name: g.last_name,
    email: g.email,
    phone: g.phone,
    status: g.status,
    responded_at: g.responded_at,
    created_at: g.created_at,
    confirmation_code: g.confirmation_code ?? null,
    plus_ones: [...(g.guest_participants ?? [])]
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map(({ id, first_name, last_name }) => ({ id, first_name, last_name })),
    checked_in: (g.check_ins ?? []).length > 0,
  }));
  return { guests, error: null };
}

export function summarize(guests: GuestRow[]): GuestSummary {
  const accepted = guests.filter((g) => g.status === "accepted");
  const plusOnes = accepted.reduce((n, g) => n + g.plus_ones.length, 0);
  return {
    coming: accepted.length + plusOnes,
    acceptedRsvps: accepted.length,
    plusOnes,
    declined: guests.filter((g) => g.status === "declined").length,
    pending: guests.filter((g) => g.status === "pending").length,
  };
}

export function fullName(p: { first_name: string; last_name: string }) {
  return `${p.first_name} ${p.last_name}`.trim();
}

/** wa.me only works with an international number, so only offer WhatsApp for "+…" numbers. */
export function whatsappLink(phone: string | null) {
  if (!phone || !phone.trim().startsWith("+")) return null;
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 8 ? `https://wa.me/${digits}` : null;
}
