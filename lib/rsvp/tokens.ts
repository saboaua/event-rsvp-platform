import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** The guest's private link token: 256 random bits. Only its hash is stored in the database. */
export function newLinkToken() {
  return randomBytes(32).toString("base64url");
}

export function isLinkTokenShape(token: string) {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}

export function sha256Hex(value: string) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

/**
 * Ticket for one attendee, derived from the private link (see migration 003). The database
 * stores sha256(ticket), so a door scanner can look it up without anyone storing the ticket itself.
 */
export function ticketToken(linkToken: string, attendeeId: string) {
  return sha256Hex(`${linkToken}:${attendeeId}`);
}

/** What the QR code on a ticket contains. */
export function ticketPayload(ticket: string) {
  return `GATHER-TICKET:${ticket}`;
}
