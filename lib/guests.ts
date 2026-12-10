import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isMissingSchema } from "@/lib/auth";
import { displayAnswer, type Answers, type RsvpQuestion } from "@/lib/events/details";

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
  plus_ones: { id: string; first_name: string; last_name: string; answers: Answers }[];
  checked_in: boolean;
  answers: Answers;
};

export type GuestSummary = {
  coming: number; // people: accepted guests + their plus-ones
  acceptedRsvps: number;
  plusOnes: number;
  declined: number;
  pending: number;
};

const BASE = "id, first_name, last_name, email, phone, status, responded_at, created_at, check_ins(id)";
// Newest database first; older ones (before migrations 003 / 006) fall back to fewer columns.
const SELECTS = [
  `${BASE}, confirmation_code, answers, guest_participants(id, first_name, last_name, created_at, answers)`,
  `${BASE}, confirmation_code, guest_participants(id, first_name, last_name, created_at)`,
  `${BASE}, guest_participants(id, first_name, last_name, created_at)`,
];

/** Every guest of an event with plus-ones, answers and check-in state. RLS limits this to the event team. */
export async function getGuestList(supabase: SupabaseClient, eventId: string) {
  let res = await supabase.from("guests").select(SELECTS[0]).eq("event_id", eventId);
  for (let i = 1; res.error && isMissingSchema(res.error) && i < SELECTS.length; i++) {
    res = await supabase.from("guests").select(SELECTS[i]).eq("event_id", eventId);
  }
  if (res.error) return { guests: [] as GuestRow[], error: res.error };

  type Raw = Omit<GuestRow, "plus_ones" | "checked_in" | "confirmation_code" | "answers"> & {
    confirmation_code?: string | null;
    answers?: Answers | null;
    guest_participants: { id: string; first_name: string; last_name: string; created_at: string; answers?: Answers | null }[] | null;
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
      .map(({ id, first_name, last_name, answers }) => ({ id, first_name, last_name, answers: answers ?? {} })),
    checked_in: (g.check_ins ?? []).length > 0,
    answers: g.answers ?? {},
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

export type AnswerTotals = { q: RsvpQuestion; counts: { label: string; n: number }[]; answered: number; asked: number }[];

/** Totals per question for the people coming, e.g. Meal choice: Chicken 12, Fish 5. */
export function answerTotals(guests: GuestRow[], questions: RsvpQuestion[]): AnswerTotals {
  const coming = guests.filter((g) => g.status === "accepted");
  return questions.map((q) => {
    const values = q.per_person
      ? coming.flatMap((g) => [g.answers[q.id], ...g.plus_ones.map((p) => p.answers[q.id])])
      : coming.map((g) => g.answers[q.id]);
    const given = values.filter((v): v is string => !!v);
    const order = q.type === "choice" ? q.options : q.type === "yesno" ? ["yes", "no"] : [];
    const counts = order.map((o) => ({ label: displayAnswer(q, o) ?? o, n: given.filter((v) => v === o).length }));
    return { q, counts, answered: given.length, asked: values.length };
  });
}
