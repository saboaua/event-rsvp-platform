# Event RSVP Platform

A multi-event RSVP and guest-management platform for birthdays, weddings, corporate events, conferences, sports and cultural events, and fundraisers.

## What works now
- Organizer accounts: sign up, email confirmation, log in, log out
- Dashboard listing your events (owned and team events)
- Create events (as a draft or published), edit, publish/unpublish, archive
- Event times entered in the event's own time zone
- Shareable public event page (`/e/<slug>`) with a downloadable QR code
- Welcome screen after sign-up
- Event team: the owner adds people who have a Gather account by email as Admin or Check-in staff, changes roles, removes people; members can leave
- Guest RSVP: form on the event page, confirmation number, confirmation email, change-RSVP link, add to calendar, optional QR tickets at the door
- Notification bell (new RSVPs, RSVP changes, added to an event team)
- Installable app: add to home screen on iPhone and Android, full-screen, offline page, bottom tab bar on phones

## Included in this starter
- Next.js App Router + TypeScript
- Responsive landing page for the product
- Tailwind CSS styling
- Initial Supabase SQL schema and row-level security policies
- Environment variable template
- Product rules and implementation notes

## Requirements
- Node.js 20.9+
- npm
- A Supabase project (needed for database/auth features; the landing page runs without it)

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## Supabase setup
1. Create a Supabase project.
2. Open SQL Editor in the Supabase dashboard.
3. Run `supabase/schema.sql`, then each file in `supabase/migrations/` in order (currently `002_notifications.sql` through `007_site_admin.sql`). Migrations are safe to run more than once.
4. Copy the project URL and the publishable (or legacy anon) key into `.env.local`. If you connected Supabase to Vercel through the integration, Vercel already has these; just redeploy.
5. In **Authentication → URL Configuration**, set **Site URL** to your app's address (e.g. `http://localhost:3000` or your Vercel URL) and add `<your-site>/auth/callback` to **Redirect URLs**, so the sign-up confirmation email returns to the app.
6. Keep the service-role key server-side only. Never expose it with a `NEXT_PUBLIC_` prefix.

`schema.sql` is written for a fresh project; run it once. It creates a profile for every new auth user automatically, and team roles work like this:

| Role | Event settings | Guests & plus-ones | Check-in | Team |
|------|----------------|--------------------|----------|------|
| Owner | edit | view / edit | scan / undo | manage |
| Admin | edit | view / edit | scan / undo | view |
| Check-in staff | view | view only | scan | view |

Published events are readable by anyone (for the public RSVP page); guest data never is.

## Product rules
1. The public event QR code opens the RSVP page; it is not an admission ticket.
2. Each attendee gets an individual ticket QR code with an unpredictable token.
3. Capacity must be checked atomically when an RSVP is created or changed.
4. Headcount includes the primary guest and all named participants.
5. Only authorized organizers/staff can access private guest information.
6. Guest edits require a secure, unguessable confirmation token.
7. Duplicate names are allowed; check-in should flag possible matches rather than merge records.
8. Archive events instead of permanently deleting operational history.

## Planned milestones
- Individual attendee QR tickets and scanner
- Excel exports and attendance reporting

The current repository is a foundation, not a production-ready RSVP system. The public RSVP and check-in flows still need to be implemented and security-tested.

## Mobile app (PWA)
- `app/manifest.ts` + `public/icons/` make the site installable; `public/sw.js` is the service worker.
- The service worker never stores pages (they contain private guest data). It caches only build assets and icons, and shows `public/offline.html` when there is no connection.
- The service worker only registers in production builds (`npm run build && npm start`, or Vercel), not in `npm run dev`.
- After changing `public/sw.js`, bump `VERSION` inside it so phones drop the old cache.

## Guest RSVP and email
- Guests RSVP on `/e/<slug>` without an account and land on `/r/<private-link>` with their confirmation number.
- Turn on "Check guests in with a QR ticket at the door" on an event to give every guest and plus-one a personal QR ticket.
- Confirmation emails are sent with [Resend](https://resend.com): set `RESEND_API_KEY` and `EMAIL_FROM` (see `.env.example`), verify your domain in Resend, and redeploy. Without a key, RSVPs still work and the page tells the guest no email was sent.
- Private links and tickets are never stored, only their SHA-256 hashes (`supabase/migrations/003_public_rsvp.sql`).

## Invite details and RSVP questions
Needs `supabase/migrations/006_invite_details.sql`.
- Hosts can add a dress code, a program for the day, up to 8 gallery photos (shrunk in the browser to 1600px), and gift registry / music / website links.
- Hosts can ask up to 8 questions (choice, yes/no or short text). A question can be required, and can be asked of every person including plus-ones (for example meal choice). The database checks the answers again (`rsvp_clean_answers`).
- Answers appear on the guest's confirmation page, on the guest list per person, and as totals ("Fish 12, Chicken 5").
- "Show who's coming" is off by default. When on, the invite shows first names and last initials only (`event_public_attendees`).

## Site admin area
Needs `supabase/migrations/007_site_admin.sql`. Then make yourself an admin in the SQL Editor:

```sql
insert into public.site_admins (user_id)
select id from auth.users where email = 'you@example.com'
on conflict do nothing;
```

Admins get an **Admin** link in the dashboard header (`/dashboard/admin`). Everyone else gets a 404 there.
- **Overview:** totals for accounts, events, RSVPs and people coming, plus the newest accounts and events.
- **Accounts:** search; disable or enable an account. A disabled account is logged out, can't log in or create events, and its events can be hidden in the same step.
- **Events:** search and filter; hide or un-hide an event (guests can't open it, and the owner can't publish it while it's hidden); delete an event with its replies and pictures.
- **Log:** every admin action, with the reason and who did it.

All checks happen in the database (`require_site_admin()`), not only in the pages.

