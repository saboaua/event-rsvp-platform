-- 007: Site-wide admin area for Gather.
--
-- Site admins can see totals, every account and every event, disable an account,
-- hide or delete an event, and every such action is written to a log.
-- Safe to run more than once.
--
-- After running it, make yourself the first admin (use your own login email):
--   insert into public.site_admins (user_id)
--   select id from auth.users where email = 'you@example.com'
--   on conflict do nothing;

-- ---------------------------------------------------------------- tables

create table if not exists public.site_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
-- No policies on purpose: nobody reads or writes this table through the API.
alter table public.site_admins enable row level security;

create table if not exists public.admin_actions (
  id bigint generated always as identity primary key,
  admin_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id uuid,
  target_label text,
  reason text,
  created_at timestamptz not null default now()
);
alter table public.admin_actions enable row level security;
create index if not exists admin_actions_created_idx on public.admin_actions(created_at desc);

alter table public.profiles add column if not exists disabled_at timestamptz;
alter table public.profiles add column if not exists disabled_reason text;

alter table public.events add column if not exists hidden_at timestamptz;
alter table public.events add column if not exists hidden_reason text;
-- What the status was before hiding, so un-hiding puts it back.
alter table public.events add column if not exists hidden_prev_status public.event_status;

-- ---------------------------------------------------------------- who is an admin

create or replace function public.is_site_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.site_admins where user_id = auth.uid());
$$;

create or replace function public.require_site_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_site_admin() then
    raise exception 'NOT_ADMIN';
  end if;
end;
$$;

-- ---------------------------------------------------------------- hidden events stay hidden

-- A hidden event is set back to draft, so every public page and RSVP function
-- (which all require status = 'published') stops showing it. This trigger stops
-- the owner from publishing it again, or from changing the hidden fields.
create or replace function public.guard_hidden_event()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.hidden_at is distinct from old.hidden_at
      or new.hidden_reason is distinct from old.hidden_reason
      or new.hidden_prev_status is distinct from old.hidden_prev_status)
     and not public.is_site_admin() then
    raise exception 'EVENT_HIDDEN';
  end if;
  if new.hidden_at is not null and new.status = 'published' then
    raise exception 'EVENT_HIDDEN';
  end if;
  return new;
end;
$$;

drop trigger if exists events_guard_hidden on public.events;
create trigger events_guard_hidden before update on public.events
  for each row execute function public.guard_hidden_event();

-- Owners can't set the hidden fields on a new event either.
create or replace function public.guard_hidden_event_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.hidden_at is not null or new.hidden_reason is not null or new.hidden_prev_status is not null)
     and not public.is_site_admin() then
    raise exception 'EVENT_HIDDEN';
  end if;
  return new;
end;
$$;

drop trigger if exists events_guard_hidden_insert on public.events;
create trigger events_guard_hidden_insert before insert on public.events
  for each row execute function public.guard_hidden_event_insert();

-- Same for accounts: only an admin can change the disabled fields.
create or replace function public.guard_disabled_profile()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.disabled_at is distinct from old.disabled_at or new.disabled_reason is distinct from old.disabled_reason)
     and not public.is_site_admin() then
    raise exception 'NOT_ADMIN';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_disabled on public.profiles;
create trigger profiles_guard_disabled before update on public.profiles
  for each row execute function public.guard_disabled_profile();

-- A disabled account can't create events, even with a session that hasn't expired yet.
drop policy if exists "Authenticated users can create own events" on public.events;
create policy "Authenticated users can create own events"
on public.events for insert to authenticated
with check (
  owner_id = (select auth.uid())
  and not exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.disabled_at is not null)
);

-- ---------------------------------------------------------------- overview

create or replace function public.admin_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  perform public.require_site_admin();
  select jsonb_build_object(
    'users', (select count(*) from auth.users),
    'users_7d', (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'users_30d', (select count(*) from auth.users where created_at > now() - interval '30 days'),
    'disabled_users', (select count(*) from public.profiles where disabled_at is not null),
    'events', (select count(*) from public.events),
    'events_published', (select count(*) from public.events where status = 'published'),
    'events_upcoming', (select count(*) from public.events where status = 'published' and starts_at > now()),
    'events_hidden', (select count(*) from public.events where hidden_at is not null),
    'events_7d', (select count(*) from public.events where created_at > now() - interval '7 days'),
    'rsvps', (select count(*) from public.guests where status <> 'pending'),
    'rsvps_7d', (select count(*) from public.guests where status <> 'pending' and responded_at > now() - interval '7 days'),
    'people_coming', (
      (select count(*) from public.guests where status = 'accepted')
      + (select count(*) from public.guest_participants gp join public.guests g on g.id = gp.guest_id where g.status = 'accepted')
    ),
    'recent_users', coalesce((
      select jsonb_agg(u order by u.created_at desc) from (
        select au.id, au.email, p.full_name, au.created_at
        from auth.users au left join public.profiles p on p.id = au.id
        order by au.created_at desc limit 6
      ) u
    ), '[]'::jsonb),
    'recent_events', coalesce((
      select jsonb_agg(e order by e.created_at desc) from (
        select ev.id, ev.title, ev.slug, ev.status, ev.created_at, ev.hidden_at, au.email as owner_email
        from public.events ev left join auth.users au on au.id = ev.owner_id
        order by ev.created_at desc limit 6
      ) e
    ), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;

-- ---------------------------------------------------------------- accounts

create or replace function public.admin_users(p_search text default '', p_limit int default 25, p_offset int default 0)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  q text := '%' || coalesce(trim(p_search), '') || '%';
  lim int := least(greatest(coalesce(p_limit, 25), 1), 100);
  result jsonb;
begin
  perform public.require_site_admin();
  with matching as (
    select au.id, au.email, p.full_name, au.created_at, au.last_sign_in_at, au.email_confirmed_at,
      p.disabled_at, p.disabled_reason,
      exists (select 1 from public.site_admins s where s.user_id = au.id) as is_admin,
      (select count(*) from public.events e where e.owner_id = au.id) as events_count
    from auth.users au left join public.profiles p on p.id = au.id
    where au.email ilike q or coalesce(p.full_name, '') ilike q
  )
  select jsonb_build_object(
    'total', (select count(*) from matching),
    'rows', coalesce((
      select jsonb_agg(m order by m.created_at desc)
      from (select * from matching order by created_at desc limit lim offset greatest(coalesce(p_offset, 0), 0)) m
    ), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;

create or replace function public.admin_set_user_disabled(
  p_user_id uuid, p_disabled boolean, p_reason text default null, p_hide_events boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  who text;
  ev record;
begin
  perform public.require_site_admin();
  if p_user_id = auth.uid() then
    raise exception 'CANNOT_CHANGE_SELF';
  end if;
  if exists (select 1 from public.site_admins where user_id = p_user_id) then
    raise exception 'TARGET_IS_ADMIN';
  end if;
  select email into who from auth.users where id = p_user_id;
  if who is null then
    raise exception 'NOT_FOUND';
  end if;

  if p_disabled then
    update public.profiles
      set disabled_at = coalesce(disabled_at, now()), disabled_reason = nullif(left(trim(coalesce(p_reason, '')), 300), '')
      where id = p_user_id;
    -- Blocks logging in and refreshing a session.
    update auth.users set banned_until = 'infinity'::timestamptz where id = p_user_id;
    -- End their open sessions: they're logged out at the next token refresh (within the hour).
    delete from auth.sessions where user_id = p_user_id;
    delete from auth.refresh_tokens where user_id::text = p_user_id::text;
    if p_hide_events then
      for ev in select id from public.events where owner_id = p_user_id and hidden_at is null loop
        perform public.admin_set_event_hidden(ev.id, true, coalesce(nullif(trim(p_reason), ''), 'Account disabled'), false);
      end loop;
    end if;
  else
    update public.profiles set disabled_at = null, disabled_reason = null where id = p_user_id;
    update auth.users set banned_until = null where id = p_user_id;
  end if;

  insert into public.admin_actions (admin_id, action, target_type, target_id, target_label, reason)
  values (auth.uid(), case when p_disabled then 'disable_user' else 'enable_user' end, 'user', p_user_id, who,
          nullif(left(trim(coalesce(p_reason, '')), 300), ''));
end;
$$;

-- ---------------------------------------------------------------- events

create or replace function public.admin_events(
  p_search text default '', p_filter text default 'all', p_limit int default 25, p_offset int default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  q text := '%' || coalesce(trim(p_search), '') || '%';
  lim int := least(greatest(coalesce(p_limit, 25), 1), 100);
  result jsonb;
begin
  perform public.require_site_admin();
  with matching as (
    select e.id, e.title, e.slug, e.status, e.starts_at, e.created_at, e.venue_name,
      e.hidden_at, e.hidden_reason, e.owner_id, au.email as owner_email, p.full_name as owner_name,
      p.disabled_at as owner_disabled_at,
      (select count(*) from public.guests g where g.event_id = e.id and g.status <> 'pending') as rsvps,
      (select count(*) from public.guests g where g.event_id = e.id and g.status = 'accepted')
        + (select count(*) from public.guest_participants gp join public.guests g on g.id = gp.guest_id
           where g.event_id = e.id and g.status = 'accepted') as coming
    from public.events e
    left join auth.users au on au.id = e.owner_id
    left join public.profiles p on p.id = e.owner_id
    where (e.title ilike q or e.slug ilike q or coalesce(au.email, '') ilike q or coalesce(e.venue_name, '') ilike q)
      and case coalesce(p_filter, 'all')
        when 'published' then e.status = 'published'
        when 'draft' then e.status = 'draft' and e.hidden_at is null
        when 'hidden' then e.hidden_at is not null
        when 'upcoming' then e.status = 'published' and e.starts_at > now()
        else true
      end
  )
  select jsonb_build_object(
    'total', (select count(*) from matching),
    'rows', coalesce((
      select jsonb_agg(m order by m.created_at desc)
      from (select * from matching order by created_at desc limit lim offset greatest(coalesce(p_offset, 0), 0)) m
    ), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;

create or replace function public.admin_set_event_hidden(
  p_event_id uuid, p_hidden boolean, p_reason text default null, p_log boolean default true
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  ev public.events;
begin
  perform public.require_site_admin();
  select * into ev from public.events where id = p_event_id for update;
  if not found then
    raise exception 'NOT_FOUND';
  end if;

  if p_hidden and ev.hidden_at is null then
    update public.events
      set hidden_prev_status = status,
          status = case when status = 'published' then 'draft'::public.event_status else status end,
          hidden_at = now(),
          hidden_reason = nullif(left(trim(coalesce(p_reason, '')), 300), '')
      where id = p_event_id;
  elsif not p_hidden and ev.hidden_at is not null then
    update public.events
      set hidden_at = null, hidden_reason = null,
          status = coalesce(hidden_prev_status, status),
          hidden_prev_status = null
      where id = p_event_id;
  else
    return; -- already as asked
  end if;

  if p_log then
    insert into public.admin_actions (admin_id, action, target_type, target_id, target_label, reason)
    values (auth.uid(), case when p_hidden then 'hide_event' else 'unhide_event' end, 'event', p_event_id, ev.title,
            nullif(left(trim(coalesce(p_reason, '')), 300), ''));
  end if;
end;
$$;

-- Deletes the event with its guests, team and notifications (all cascade).
-- The app removes the event's pictures from storage first.
create or replace function public.admin_delete_event(p_event_id uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  t text;
begin
  perform public.require_site_admin();
  delete from public.events where id = p_event_id returning title into t;
  if t is null then
    raise exception 'NOT_FOUND';
  end if;
  insert into public.admin_actions (admin_id, action, target_type, target_id, target_label, reason)
  values (auth.uid(), 'delete_event', 'event', p_event_id, t, nullif(left(trim(coalesce(p_reason, '')), 300), ''));
end;
$$;

-- ---------------------------------------------------------------- log

create or replace function public.admin_log(p_limit int default 50, p_offset int default 0)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
begin
  perform public.require_site_admin();
  select jsonb_build_object(
    'total', (select count(*) from public.admin_actions),
    'rows', coalesce((
      select jsonb_agg(x order by x.created_at desc) from (
        select a.id, a.action, a.target_type, a.target_id, a.target_label, a.reason, a.created_at, au.email as admin_email
        from public.admin_actions a left join auth.users au on au.id = a.admin_id
        order by a.created_at desc
        limit least(greatest(coalesce(p_limit, 50), 1), 200) offset greatest(coalesce(p_offset, 0), 0)
      ) x
    ), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;

-- ---------------------------------------------------------------- storage

-- Admins may list and delete an event's pictures (needed to delete an event).
do $$
begin
  if exists (select 1 from information_schema.tables where table_schema = 'storage' and table_name = 'objects') then
    drop policy if exists "Site admins can see cover files" on storage.objects;
    create policy "Site admins can see cover files" on storage.objects for select to authenticated
      using (bucket_id = 'event-covers' and public.is_site_admin());
    drop policy if exists "Site admins can delete covers" on storage.objects;
    create policy "Site admins can delete covers" on storage.objects for delete to authenticated
      using (bucket_id = 'event-covers' and public.is_site_admin());
  end if;
end;
$$;

-- ---------------------------------------------------------------- grants

revoke all on function public.require_site_admin() from public, anon;
revoke all on function public.guard_hidden_event() from public, anon, authenticated;
revoke all on function public.guard_hidden_event_insert() from public, anon, authenticated;
revoke all on function public.guard_disabled_profile() from public, anon, authenticated;
revoke all on function public.admin_stats() from public, anon;
revoke all on function public.admin_users(text, int, int) from public, anon;
revoke all on function public.admin_set_user_disabled(uuid, boolean, text, boolean) from public, anon;
revoke all on function public.admin_events(text, text, int, int) from public, anon;
revoke all on function public.admin_set_event_hidden(uuid, boolean, text, boolean) from public, anon;
revoke all on function public.admin_delete_event(uuid, text) from public, anon;
revoke all on function public.admin_log(int, int) from public, anon;

grant execute on function public.is_site_admin() to authenticated;
grant execute on function public.require_site_admin() to authenticated;
grant execute on function public.admin_stats() to authenticated;
grant execute on function public.admin_users(text, int, int) to authenticated;
grant execute on function public.admin_set_user_disabled(uuid, boolean, text, boolean) to authenticated;
grant execute on function public.admin_events(text, text, int, int) to authenticated;
grant execute on function public.admin_set_event_hidden(uuid, boolean, text, boolean) to authenticated;
grant execute on function public.admin_delete_event(uuid, text) to authenticated;
grant execute on function public.admin_log(int, int) to authenticated;
