# Product specification

## Users and access
- **Organizer:** creates events, manages settings, guest lists, reports, and team access.
- **Check-in staff:** scans tickets and views only the event information needed at the entrance.
- **Guest:** opens a public event link/QR code and submits an RSVP without creating an account.

## Event types
Birthdays, weddings, private parties, corporate events, conferences, sports events, cultural events, fundraisers, and other gatherings.

## Main workflows
1. Organizer creates an event and publishes it.
2. Platform creates a public RSVP URL and event QR code.
3. Organizer shares it by WhatsApp, email, social media, or printed invitation.
4. Guest responds and may add named plus-one participants if enabled.
5. Organizer monitors accepted, declined, pending, and total headcount.
6. Each accepted attendee receives a unique ticket QR code.
7. Staff scan individual tickets; the system prevents duplicate check-in.
8. Organizer exports guest and participant data to Excel.

## Counting rules
An RSVP record represents the primary guest. Each plus-one is a separate named participant. Total expected attendance is the number of accepted primary guests plus their accepted participants. Do not treat the plus-one count as a separate guest RSVP.

## Privacy and security
- Public event pages expose only published event information.
- Guest personal details are private.
- Confirmation/edit links use high-entropy random tokens; store only token hashes.
- Check-in tokens are unguessable and validated server-side.
- Enforce event capacity atomically in a database transaction/RPC.
- Never rely on a hidden UI control for authorization.
- Do not expose Supabase service-role credentials in client code.

## Reporting
Excel export should include:
- Guest sheet: primary guest, contact details, RSVP status, participant count, RSVP timestamp.
- Participants sheet: participant name, associated primary guest, ticket/check-in status.
- Summary: accepted, declined, pending, expected headcount, checked-in headcount.
