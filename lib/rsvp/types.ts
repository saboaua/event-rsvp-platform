import type { Answers, RsvpQuestion } from "@/lib/events/details";

export type RsvpStatus = "accepted" | "declined";

export type RsvpRecord = {
  guest: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    status: RsvpStatus | "pending";
    confirmation_code: string;
    responded_at: string | null;
    answers?: Answers;
  };
  participants: { id: string; first_name: string; last_name: string; answers?: Answers }[];
  event: {
    title: string;
    slug: string;
    description: string | null;
    starts_at: string;
    ends_at: string | null;
    timezone: string;
    venue_name: string | null;
    venue_address: string | null;
    rsvp_deadline: string | null;
    allow_guest_edits: boolean;
    allow_plus_ones: boolean;
    max_plus_ones: number;
    require_ticket: boolean;
    status: "draft" | "published" | "archived";
    rsvp_questions?: RsvpQuestion[];
    dress_code?: string | null;
    /** Spots left not counting this guest's own party; null = no limit. */
    spots_left: number | null;
  };
};

export type PartyMember = { first_name: string; last_name: string; answers?: Answers };

export type RsvpFormState = {
  error?: string;
  fieldErrors?: Partial<Record<"status" | "first_name" | "last_name" | "email" | "phone" | "guests", string>>;
  values?: {
    status?: string;
    first_name?: string;
    last_name?: string;
    email?: string;
    phone?: string;
    guests?: PartyMember[];
    answers?: Answers;
  };
  /** Missing answers, keyed by field name (q_<id> or guest_q_<row>_<id>). */
  answerErrors?: Record<string, string>;
};

/** Turns the database's error codes into words a guest understands. */
export function describeRsvpError(message: string, maxPlusOnes = 0) {
  const [code, arg] = message.split(":");
  switch (code) {
    case "ALREADY_RESPONDED":
      return "You've already responded with this email. Use the link in your confirmation email to see or change your RSVP.";
    case "EVENT_FULL": {
      const n = Number(arg);
      return n > 0
        ? `Only ${n} ${n === 1 ? "spot is" : "spots are"} left. Remove a guest and try again.`
        : "Sorry, this event is full.";
    }
    case "TOO_MANY_GUESTS":
      return `You can bring up to ${arg || maxPlusOnes} ${Number(arg || maxPlusOnes) === 1 ? "guest" : "guests"}.`;
    case "PLUS_ONES_NOT_ALLOWED":
      return "This event doesn't allow extra guests.";
    case "GUEST_NAME_REQUIRED":
      return "Enter a first name for each guest you're bringing.";
    case "RSVP_CLOSED":
      return "RSVPs for this event are closed.";
    case "EDITS_NOT_ALLOWED":
      return "The host doesn't allow changes to RSVPs for this event.";
    case "NAME_REQUIRED":
      return "Enter your first and last name.";
    case "EMAIL_REQUIRED":
      return "Enter a valid email address.";
    case "ANSWER_REQUIRED":
      return `Please answer: ${message.slice("ANSWER_REQUIRED:".length) || "the required questions"}.`;
    case "NOT_FOUND":
      return "This event isn't open for RSVPs.";
    default:
      return "Something went wrong saving your RSVP. Please try again.";
  }
}
