-- 005: Event team — add people who already have a Gather account, list the team, leave a team.
-- Run after 004_invite_design.sql. Safe to run more than once.
--
-- People can only see their own profile, so the app can't look someone up by email itself.
-- add_event_member does that lookup inside the database, only for the event's owner,
-- and returns just the name it found.

create or replace function public.add_event_member(p_event_id uuid, p_email text, p_role public.member_role)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  target uuid;
  owner uuid;
  name text;
begin
  select owner_id into owner from public.events where id = p_event_id;
  if owner is null or owner is distinct from auth.uid() then
    raise exception 'NOT_OWNER';
  end if;
  if p_role not in ('admin', 'checkin_staff') then
    raise exception 'INVALID_ROLE';
  end if;

  select u.id into target from auth.users u where lower(u.email) = lower(trim(p_email)) limit 1;
  if target is null then
    raise exception 'NO_ACCOUNT';
  end if;
  if target = owner then
    raise exception 'IS_OWNER';
  end if;
  if exists (select 1 from public.event_members where event_id = p_event_id and user_id = target) then
    raise exception 'ALREADY_MEMBER';
  end if;

  -- Accounts made before profiles existed get one now.
  insert into public.profiles (id) values (target) on conflict (id) do nothing;
  insert into public.event_members (event_id, user_id, role) values (p_event_id, target, p_role);

  select coalesce(nullif(trim(p.full_name), ''), split_part(lower(trim(p_email)), '@', 1)) into name
  from public.profiles p where p.id = target;
  return jsonb_build_object('user_id', target, 'name', name);
end;
$$;

-- The owner plus everyone on the team, for any team member. Emails are shown to the owner only.
create or replace function public.list_event_team(p_event_id uuid)
returns table (user_id uuid, name text, email text, role public.member_role, is_owner boolean, added_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  with ev as (
    select id, owner_id, created_at from public.events
    where id = p_event_id and public.is_event_member(id)
  ),
  people as (
    select ev.owner_id as user_id, 'owner'::public.member_role as role, true as is_owner, ev.created_at as added_at from ev
    union all
    select m.user_id, m.role, false, m.created_at from public.event_members m join ev on ev.id = m.event_id
    where m.user_id <> ev.owner_id
  )
  select p.user_id,
         coalesce(nullif(trim(pr.full_name), ''), split_part(u.email, '@', 1), 'Team member') as name,
         case when (select owner_id from ev) = auth.uid() or p.user_id = auth.uid() then u.email else null end as email,
         p.role, p.is_owner, p.added_at
  from people p
  left join public.profiles pr on pr.id = p.user_id
  left join auth.users u on u.id = p.user_id
  order by p.is_owner desc, p.added_at;
$$;

revoke execute on function public.add_event_member(uuid, text, public.member_role) from public, anon;
grant execute on function public.add_event_member(uuid, text, public.member_role) to authenticated;
revoke execute on function public.list_event_team(uuid) from public, anon;
grant execute on function public.list_event_team(uuid) to authenticated;

-- Members can take themselves off a team.
drop policy if exists "Members can leave a team" on public.event_members;
create policy "Members can leave a team"
on public.event_members for delete to authenticated
using (user_id = (select auth.uid()));

-- Owners can't hand out the owner role through the team list (ownership stays on events.owner_id).
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'event_members_role_not_owner') then
    -- Existing 'owner' rows (none are created by the app) are kept valid.
    alter table public.event_members add constraint event_members_role_not_owner check (role <> 'owner') not valid;
  end if;
end $$;
