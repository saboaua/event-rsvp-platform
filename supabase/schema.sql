-- Event RSVP Platform: initial schema
-- Run once in the Supabase SQL Editor on a fresh project.
-- Review RLS policies before production launch.

create extension if not exists pgcrypto;

create type public.event_status as enum ('draft', 'published', 'archived');
create type public.rsvp_status as enum ('pending', 'accepted', 'declined');
create type public.member_role as enum ('owner', 'admin', 'checkin_staff');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  title text not null check (length(trim(title)) > 0),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category text,
  description text,
  image_url text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  timezone text not null default 'UTC',
  venue_name text,
  venue_address text,
  rsvp_deadline timestamptz,
  capacity integer check (capacity is null or capacity >= 1),
  max_plus_ones integer not null default 0 check (max_plus_ones >= 0),
  allow_plus_ones boolean not null default false,
  allow_guest_edits boolean not null default false,
  status public.event_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_ends_after_start check (ends_at is null or ends_at >= starts_at),
  constraint events_plus_ones_consistent check (allow_plus_ones or max_plus_ones = 0)
);

create table public.event_members (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.member_role not null,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

-- One row per RSVP. The primary guest is also an attendee and gets a ticket.
create table public.guests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  first_name text not null,
  last_name text not null,
  email text,
  phone text,
  status public.rsvp_status not null default 'pending',
  responded_at timestamptz,
  confirmation_token_hash text unique,
  ticket_token_hash text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Named plus-ones. Each is a separate attendee with its own ticket.
create table public.guest_participants (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null references public.guests(id) on delete cascade,
  first_name text not null,
  last_name text not null,
  ticket_token_hash text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.check_ins (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  guest_id uuid references public.guests(id) on delete cascade,
  participant_id uuid references public.guest_participants(id) on delete cascade,
  checked_in_by uuid references public.profiles(id) on delete set null,
  checked_in_at timestamptz not null default now(),
  constraint check_in_one_attendee check (
    (guest_id is not null and participant_id is null) or
    (guest_id is null and participant_id is not null)
  )
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index events_owner_id_idx on public.events(owner_id);
create index events_status_idx on public.events(status);
create index event_members_user_id_idx on public.event_members(user_id);
create index guests_event_id_idx on public.guests(event_id);
create index guests_event_status_idx on public.guests(event_id, status);
create index participants_guest_id_idx on public.guest_participants(guest_id);
create index check_ins_event_id_idx on public.check_ins(event_id);

-- Prevent duplicate check-in of the same attendee.
create unique index check_ins_guest_unique on public.check_ins(guest_id) where guest_id is not null;
create unique index check_ins_participant_unique on public.check_ins(participant_id) where participant_id is not null;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- Keep updated_at current.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger events_set_updated_at before update on public.events
  for each row execute function public.set_updated_at();
create trigger guests_set_updated_at before update on public.guests
  for each row execute function public.set_updated_at();
create trigger guest_participants_set_updated_at before update on public.guest_participants
  for each row execute function public.set_updated_at();

-- Create a profile for every new auth user. Without this, inserting an event
-- fails because events.owner_id references profiles.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for users who signed up before this script ran.
insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;

-- Ownership can only be transferred by the current owner.
create or replace function public.protect_event_owner()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.owner_id is distinct from old.owner_id and old.owner_id is distinct from auth.uid() then
    raise exception 'Only the event owner can transfer ownership';
  end if;
  return new;
end;
$$;

create trigger events_protect_owner before update on public.events
  for each row execute function public.protect_event_owner();

-- A check-in must reference an attendee that belongs to the same event.
create or replace function public.validate_check_in()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  attendee_event uuid;
  attendee_status public.rsvp_status;
begin
  if new.guest_id is not null then
    select g.event_id, g.status into attendee_event, attendee_status
    from public.guests g where g.id = new.guest_id;
  else
    select g.event_id, g.status into attendee_event, attendee_status
    from public.guest_participants p
    join public.guests g on g.id = p.guest_id
    where p.id = new.participant_id;
  end if;

  if attendee_event is distinct from new.event_id then
    raise exception 'Attendee does not belong to this event';
  end if;

  if attendee_status <> 'accepted' then
    raise exception 'Only accepted RSVPs can be checked in';
  end if;

  return new;
end;
$$;

create trigger check_ins_validate before insert or update on public.check_ins
  for each row execute function public.validate_check_in();

-- ---------------------------------------------------------------------------
-- Access helpers
-- ---------------------------------------------------------------------------

-- Any team member (owner, admin or check-in staff).
create or replace function public.is_event_member(target_event_id uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1 from public.events
    where id = target_event_id and owner_id = auth.uid()
  ) or exists (
    select 1 from public.event_members
    where event_id = target_event_id and user_id = auth.uid()
  );
$$;

-- Owner or admin: may edit the event, guests and team. Check-in staff may not.
create or replace function public.is_event_manager(target_event_id uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1 from public.events
    where id = target_event_id and owner_id = auth.uid()
  ) or exists (
    select 1 from public.event_members
    where event_id = target_event_id and user_id = auth.uid()
      and role in ('owner', 'admin')
  );
$$;

create or replace function public.is_event_owner(target_event_id uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1 from public.events
    where id = target_event_id and owner_id = auth.uid()
  );
$$;

revoke execute on function public.is_event_member(uuid) from public, anon;
revoke execute on function public.is_event_manager(uuid) from public, anon;
revoke execute on function public.is_event_owner(uuid) from public, anon;
grant execute on function public.is_event_member(uuid) to authenticated;
grant execute on function public.is_event_manager(uuid) to authenticated;
grant execute on function public.is_event_owner(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.event_members enable row level security;
alter table public.guests enable row level security;
alter table public.guest_participants enable row level security;
alter table public.check_ins enable row level security;

-- Profiles
create policy "Users can view own profile"
on public.profiles for select to authenticated
using (id = (select auth.uid()));

create policy "Users can update own profile"
on public.profiles for update to authenticated
using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Events
create policy "Anyone can view published events"
on public.events for select to anon, authenticated
using (status = 'published');

create policy "Team members can view their events"
on public.events for select to authenticated
using (public.is_event_member(id));

create policy "Authenticated users can create own events"
on public.events for insert to authenticated
with check (owner_id = (select auth.uid()));

create policy "Managers can update events"
on public.events for update to authenticated
using (public.is_event_manager(id))
with check (public.is_event_manager(id));
-- No delete policy: archive events (status = 'archived') instead of deleting.

-- Event team
create policy "Team members can view the team"
on public.event_members for select to authenticated
using (public.is_event_member(event_id));

create policy "Owners can add team members"
on public.event_members for insert to authenticated
with check (public.is_event_owner(event_id));

create policy "Owners can change team roles"
on public.event_members for update to authenticated
using (public.is_event_owner(event_id))
with check (public.is_event_owner(event_id));

create policy "Owners can remove team members"
on public.event_members for delete to authenticated
using (public.is_event_owner(event_id));

-- Guests: all team members can read (needed at check-in); only managers write.
create policy "Team members can view guests"
on public.guests for select to authenticated
using (public.is_event_member(event_id));

create policy "Managers can add guests"
on public.guests for insert to authenticated
with check (public.is_event_manager(event_id));

create policy "Managers can update guests"
on public.guests for update to authenticated
using (public.is_event_manager(event_id))
with check (public.is_event_manager(event_id));

create policy "Managers can delete guests"
on public.guests for delete to authenticated
using (public.is_event_manager(event_id));

-- Participants
create policy "Team members can view participants"
on public.guest_participants for select to authenticated
using (
  exists (
    select 1 from public.guests g
    where g.id = guest_id and public.is_event_member(g.event_id)
  )
);

create policy "Managers can add participants"
on public.guest_participants for insert to authenticated
with check (
  exists (
    select 1 from public.guests g
    where g.id = guest_id and public.is_event_manager(g.event_id)
  )
);

create policy "Managers can update participants"
on public.guest_participants for update to authenticated
using (
  exists (
    select 1 from public.guests g
    where g.id = guest_id and public.is_event_manager(g.event_id)
  )
)
with check (
  exists (
    select 1 from public.guests g
    where g.id = guest_id and public.is_event_manager(g.event_id)
  )
);

create policy "Managers can delete participants"
on public.guest_participants for delete to authenticated
using (
  exists (
    select 1 from public.guests g
    where g.id = guest_id and public.is_event_manager(g.event_id)
  )
);

-- Check-ins: any team member can scan; only managers can undo.
create policy "Team members can view check-ins"
on public.check_ins for select to authenticated
using (public.is_event_member(event_id));

create policy "Team members can check in attendees"
on public.check_ins for insert to authenticated
with check (
  public.is_event_member(event_id)
  and checked_in_by = (select auth.uid())
);

create policy "Managers can undo check-ins"
on public.check_ins for delete to authenticated
using (public.is_event_manager(event_id));

-- Public RSVP submission and secure guest editing should be implemented via
-- server-side functions/RPC with strict validation and atomic capacity checks.
-- Do not expose unrestricted anonymous INSERT/UPDATE policies on guest tables.
