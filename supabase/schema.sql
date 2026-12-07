-- Event RSVP Platform: initial schema
-- Run in Supabase SQL Editor. Review RLS policies before production launch.

create extension if not exists pgcrypto;

create type public.event_status as enum ('draft', 'published', 'archived');
create type public.rsvp_status as enum ('pending', 'accepted', 'declined');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  slug text not null unique,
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
  updated_at timestamptz not null default now()
);

create table public.event_members (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'checkin_staff')),
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create table public.guests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  first_name text not null,
  last_name text not null,
  email text,
  phone text,
  status public.rsvp_status not null default 'pending',
  confirmation_token_hash text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.guest_participants (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null references public.guests(id) on delete cascade,
  first_name text not null,
  last_name text not null,
  ticket_token_hash text unique,
  created_at timestamptz not null default now()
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

create index events_owner_id_idx on public.events(owner_id);
create index events_status_idx on public.events(status);
create index guests_event_id_idx on public.guests(event_id);
create index participants_guest_id_idx on public.guest_participants(guest_id);
create index check_ins_event_id_idx on public.check_ins(event_id);

create or replace function public.is_event_member(target_event_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.event_members
    where event_id = target_event_id and user_id = auth.uid()
  ) or exists (
    select 1 from public.events
    where id = target_event_id and owner_id = auth.uid()
  );
$$;

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.event_members enable row level security;
alter table public.guests enable row level security;
alter table public.guest_participants enable row level security;
alter table public.check_ins enable row level security;

create policy "Users can view own profile"
on public.profiles for select to authenticated
using (id = auth.uid());

create policy "Users can update own profile"
on public.profiles for update to authenticated
using (id = auth.uid()) with check (id = auth.uid());

create policy "Owners and members can view events"
on public.events for select to authenticated
using (owner_id = auth.uid() or public.is_event_member(id));

create policy "Authenticated users can create own events"
on public.events for insert to authenticated
with check (owner_id = auth.uid());

create policy "Owners and members can update events"
on public.events for update to authenticated
using (owner_id = auth.uid() or public.is_event_member(id))
with check (owner_id = auth.uid() or public.is_event_member(id));

create policy "Members can view event membership"
on public.event_members for select to authenticated
using (public.is_event_member(event_id));

create policy "Members can view guests"
on public.guests for select to authenticated
using (public.is_event_member(event_id));

create policy "Members can manage guests"
on public.guests for all to authenticated
using (public.is_event_member(event_id))
with check (public.is_event_member(event_id));

create policy "Members can view participants"
on public.guest_participants for select to authenticated
using (
  exists (
    select 1 from public.guests g
    where g.id = guest_id and public.is_event_member(g.event_id)
  )
);

create policy "Members can manage participants"
on public.guest_participants for all to authenticated
using (
  exists (
    select 1 from public.guests g
    where g.id = guest_id and public.is_event_member(g.event_id)
  )
)
with check (
  exists (
    select 1 from public.guests g
    where g.id = guest_id and public.is_event_member(g.event_id)
  )
);

create policy "Members can view check-ins"
on public.check_ins for select to authenticated
using (public.is_event_member(event_id));

create policy "Members can create check-ins"
on public.check_ins for insert to authenticated
with check (public.is_event_member(event_id));

-- Public RSVP submission and secure guest editing should be implemented via
-- server-side functions/RPC with strict validation and atomic capacity checks.
-- Do not expose unrestricted anonymous INSERT/UPDATE policies on guest tables.
