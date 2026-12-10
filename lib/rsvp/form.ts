import { readAnswers, type RsvpQuestion } from "@/lib/events/details";
import type { PartyMember } from "./types";

/**
 * Plus-ones arrive as guest_first_0, guest_last_0, guest_first_1… with their answers as
 * guest_q_0_<question id>. Empty rows are dropped.
 */
export function readParty(formData: FormData, questions: RsvpQuestion[] = [], max = 10): PartyMember[] {
  const perPerson = questions.filter((q) => q.per_person);
  const party: PartyMember[] = [];
  for (let i = 0; i < max; i++) {
    const first = String(formData.get(`guest_first_${i}`) ?? "").trim().slice(0, 80);
    const last = String(formData.get(`guest_last_${i}`) ?? "").trim().slice(0, 80);
    if (first || last) party.push({ first_name: first, last_name: last, answers: readAnswers(formData, perPerson, `guest_q_${i}_`) });
  }
  return party;
}
