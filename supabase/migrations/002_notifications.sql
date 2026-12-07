-- 002: In-app notifications (the bell).
-- Run after schema.sql. Safe to run more than once.
--
-- Notifications are only ever created by the database triggers below, never directly by
-- the app, so users can't create notifications for each other.

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('welcome', 'rsvp_new', 'rsvp_changed', 'team_added')),
  title text not null,
  body text,
  link text check (link is null or link ~ '^/[^/\\]'),
  event_id uuid references public.events(id) on delete cascade,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_created_idx on public.notifications(user_id, created_at desc);
create index if not exists notifications_user_unread_idx on public.notifications(user_id) where read_at is null;

alter table public.notifications enable row level security;

drop policy if exists "Users can view own notifications" on public.notifications;
create policy "Users can view own notifications"
on public.notifications for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users can mark own notifications read" on public.notifications;
create policy "Users can mark own notifications read"
on public.notifications for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Users can delete own notifications" on public.notifications;
create policy "Users can delete own notifications"
on public.notifications for delete to authenticated
using (user_id = (select auth.uid()));

-- Users may only change read_at, and may not insert at all.
revoke all on public.notifications from anon, authenticated;
grant select, delete on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- Owner plus owner/admin team members of an event.
create or replace function public.event_manager_ids(target_event_id uuid)
returns uuid[]
language sql
security definer
set search_path = ''
stable
as $$
  select coalesce(array_agg(distinct id), '{}')
  from (
    select owner_id as id from public.events where id = target_event_id
    union
    select user_id from public.event_members
    where event_id = target_event_id and role in ('owner', 'admin')
  ) managers;
$$;

-- Insert one notification per recipient, skipping whoever performed the action.
create or replace function public.notify_users(
  recipients uuid[],
  p_kind text,
  p_title text,
  p_body text,
  p_link text,
  p_event_id uuid
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (user_id, kind, title, body, link, event_id)
  select r, p_kind, p_title, p_body, p_link, p_event_id
  from unnest(recipients) as r
  where r is distinct from auth.uid();
$$;

revoke execute on function public.event_manager_ids(uuid) from public, anon, authenticated;
revoke execute on function public.notify_users(uuid[], text, text, text, text, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- Welcome message for every new account.
create or replace function public.notify_welcome()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notifications (user_id, kind, title, body, link)
  values (
    new.id,
    'welcome',
    'Welcome to Gather',
    'Create your first event, publish it and share the link or QR code with your guests.',
    '/dashboard/events/new'
  );
  return new;
end;
$$;

drop trigger if exists profiles_notify_welcome on public.profiles;
create trigger profiles_notify_welcome
  after insert on public.profiles
  for each row execute function public.notify_welcome();

-- New RSVP, or an RSVP that changed.
create or replace function public.notify_rsvp()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ev record;
  guest_name text := trim(new.first_name || ' ' || new.last_name);
  msg text;
begin
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then
    return new;
  end if;

  select id, title into ev from public.events where id = new.event_id;

  msg := case new.status
    when 'accepted' then guest_name || ' is coming'
    when 'declined' then guest_name || ' can''t make it'
    else guest_name || ' was added to the guest list'
  end;
  if tg_op = 'UPDATE' then
    msg := guest_name || ' changed their RSVP to ' ||
      case new.status when 'accepted' then 'going' when 'declined' then 'not going' else 'undecided' end;
  end if;

  perform public.notify_users(
    public.event_manager_ids(ev.id),
    case when tg_op = 'INSERT' then 'rsvp_new' else 'rsvp_changed' end,
    msg,
    ev.title,
    '/dashboard/events/' || ev.id,
    ev.id
  );
  return new;
end;
$$;

drop trigger if exists guests_notify_rsvp on public.guests;
create trigger guests_notify_rsvp
  after insert or update of status on public.guests
  for each row execute function public.notify_rsvp();

-- Added to an event team.
create or replace function public.notify_team_added()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ev_title text;
begin
  select title into ev_title from public.events where id = new.event_id;
  perform public.notify_users(
    array[new.user_id],
    'team_added',
    'You''ve been added to ' || ev_title,
    'Your role: ' || case new.role when 'owner' then 'Owner' when 'admin' then 'Admin' else 'Check-in staff' end,
    '/dashboard/events/' || new.event_id,
    new.event_id
  );
  return new;
end;
$$;

drop trigger if exists event_members_notify_added on public.event_members;
create trigger event_members_notify_added
  after insert on public.event_members
  for each row execute function public.notify_team_added();

-- Welcome existing accounts once.
insert into public.notifications (user_id, kind, title, body, link)
select p.id, 'welcome', 'Welcome to Gather',
  'Create your first event, publish it and share the link or QR code with your guests.',
  '/dashboard/events/new'
from public.profiles p
where not exists (select 1 from public.notifications n where n.user_id = p.id and n.kind = 'welcome');
