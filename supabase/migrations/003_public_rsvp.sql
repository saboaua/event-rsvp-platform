-- 003: Public RSVP (guests respond without an account).
-- Run after 002_notifications.sql. Safe to run more than once.
--
-- Guests never touch the tables directly. Three functions do the work, each with its own checks:
--   submit_rsvp   new response: deadline, duplicate email, plus-one limit, capacity (atomic)
--   get_rsvp      the guest's own response, found by their private link
--   update_rsvp   change or cancel, if the organizer allows changes and the deadline hasn't passed
-- The private link token and the ticket tokens are never stored, only their SHA-256 hashes.
-- Ticket token for an attendee = sha256_hex(link_token || ':' || attendee_id), so whoever holds the
-- private link can show the tickets, and nobody else can work them out.

alter table public.events add column if not exists require_ticket boolean not null default false;
comment on column public.events.require_ticket is 'Guests must show a personal QR ticket at the door.';

alter table public.guests add column if not exists confirmation_code text;
create unique index if not exists guests_event_confirmation_code_uq on public.guests(event_id, confirmation_code);
create index if not exists guests_event_email_idx on public.guests(event_id, lower(email));

create or replace function public.sha256_hex(v text)
returns text
language sql
immutable
set search_path = ''
as $$ select encode(sha256(convert_to(v, 'UTF8')), 'hex') $$;

-- Accepted primary guests plus their named plus-ones.
create or replace function public.event_headcount(target_event_id uuid, exclude_guest uuid default null)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(count(*), 0)::int + coalesce((
    select count(*) from public.guest_participants p
    join public.guests g on g.id = p.guest_id
    where g.event_id = target_event_id and g.status = 'accepted' and g.id is distinct from exclude_guest
  ), 0)::int
  from public.guests g
  where g.event_id = target_event_id and g.status = 'accepted' and g.id is distinct from exclude_guest;
$$;

-- Spots left for a published event (null = no limit). Safe to show the public.
create or replace function public.event_spots_left(p_slug text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case when e.capacity is null then null
              else greatest(e.capacity - public.event_headcount(e.id), 0) end
  from public.events e
  where e.slug = p_slug and e.status = 'published';
$$;

-- Easy-to-read reference like RSVP-7K3P9Q (no 0/O/1/I). A reference, not a secret.
create or replace function public.new_confirmation_code(target_event_id uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  alphabet constant text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  code text;
begin
  loop
    code := 'RSVP-';
    for i in 1..6 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.guests where event_id = target_event_id and confirmation_code = code);
  end loop;
  return code;
end;
$$;

-- (Re)write the plus-ones and ticket hashes for a guest.
create or replace function public.rsvp_write_party(p_guest_id uuid, p_link_token text, p_status public.rsvp_status, p_participants jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  item jsonb;
  pid uuid;
begin
  delete from public.guest_participants where guest_id = p_guest_id;

  if p_status = 'accepted' then
    update public.guests
      set ticket_token_hash = public.sha256_hex(public.sha256_hex(p_link_token || ':' || p_guest_id::text))
      where id = p_guest_id;

    for item in select * from jsonb_array_elements(coalesce(p_participants, '[]'::jsonb)) loop
      insert into public.guest_participants (guest_id, first_name, last_name)
      values (p_guest_id, left(trim(item ->> 'first_name'), 80), coalesce(left(trim(item ->> 'last_name'), 80), ''))
      returning id into pid;
      update public.guest_participants
        set ticket_token_hash = public.sha256_hex(public.sha256_hex(p_link_token || ':' || pid::text))
        where id = pid;
    end loop;
  else
    update public.guests set ticket_token_hash = null where id = p_guest_id;
  end if;
end;
$$;

create or replace function public.rsvp_check_party(ev public.events, p_status public.rsvp_status, p_participants jsonb)
returns integer
language plpgsql
stable
set search_path = ''
as $$
declare
  n int := coalesce(jsonb_array_length(p_participants), 0);
  item jsonb;
begin
  if p_status not in ('accepted', 'declined') then
    raise exception 'INVALID_STATUS';
  end if;
  if p_status = 'declined' then
    return 0;
  end if;
  if n > 0 and not ev.allow_plus_ones then
    raise exception 'PLUS_ONES_NOT_ALLOWED';
  end if;
  if n > ev.max_plus_ones then
    raise exception 'TOO_MANY_GUESTS:%', ev.max_plus_ones;
  end if;
  for item in select * from jsonb_array_elements(coalesce(p_participants, '[]'::jsonb)) loop
    if length(trim(coalesce(item ->> 'first_name', ''))) = 0 then
      raise exception 'GUEST_NAME_REQUIRED';
    end if;
  end loop;
  return n;
end;
$$;

create or replace function public.submit_rsvp(
  p_slug text,
  p_link_token text,
  p_status public.rsvp_status,
  p_first_name text,
  p_last_name text,
  p_email text,
  p_phone text default null,
  p_participants jsonb default '[]'::jsonb
)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  ev public.events;
  n int;
  new_id uuid;
  code text;
  spots int;
begin
  if length(coalesce(p_link_token, '')) < 32 then
    raise exception 'INVALID_TOKEN';
  end if;
  if length(trim(coalesce(p_first_name, ''))) = 0 or length(trim(coalesce(p_last_name, ''))) = 0 then
    raise exception 'NAME_REQUIRED';
  end if;
  if coalesce(p_email, '') !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'EMAIL_REQUIRED';
  end if;

  -- Lock the event row so two guests can't take the last spot at the same time.
  select * into ev from public.events where slug = p_slug and status = 'published' for update;
  if not found then
    raise exception 'NOT_FOUND';
  end if;
  if now() > coalesce(ev.rsvp_deadline, ev.starts_at) then
    raise exception 'RSVP_CLOSED';
  end if;

  n := public.rsvp_check_party(ev, p_status, p_participants);

  if exists (select 1 from public.guests where event_id = ev.id and lower(email) = lower(trim(p_email))) then
    raise exception 'ALREADY_RESPONDED';
  end if;

  if p_status = 'accepted' and ev.capacity is not null then
    spots := ev.capacity - public.event_headcount(ev.id);
    if 1 + n > spots then
      raise exception 'EVENT_FULL:%', greatest(spots, 0);
    end if;
  end if;

  code := public.new_confirmation_code(ev.id);
  insert into public.guests (event_id, first_name, last_name, email, phone, status, responded_at, confirmation_code, confirmation_token_hash)
  values (ev.id, left(trim(p_first_name), 80), left(trim(p_last_name), 80), lower(trim(p_email)),
          nullif(left(trim(coalesce(p_phone, '')), 40), ''), p_status, now(), code, public.sha256_hex(p_link_token))
  returning id into new_id;

  perform public.rsvp_write_party(new_id, p_link_token, p_status, case when p_status = 'accepted' then p_participants else '[]'::jsonb end);
  return code;
end;
$$;

create or replace function public.get_rsvp(p_link_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'guest', jsonb_build_object(
      'id', g.id, 'first_name', g.first_name, 'last_name', g.last_name, 'email', g.email,
      'status', g.status, 'confirmation_code', g.confirmation_code, 'responded_at', g.responded_at),
    'participants', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'first_name', p.first_name, 'last_name', p.last_name) order by p.created_at, p.id)
      from public.guest_participants p where p.guest_id = g.id), '[]'::jsonb),
    'event', jsonb_build_object(
      'title', e.title, 'slug', e.slug, 'description', e.description, 'starts_at', e.starts_at, 'ends_at', e.ends_at,
      'timezone', e.timezone, 'venue_name', e.venue_name, 'venue_address', e.venue_address,
      'rsvp_deadline', e.rsvp_deadline, 'allow_guest_edits', e.allow_guest_edits, 'allow_plus_ones', e.allow_plus_ones,
      'max_plus_ones', e.max_plus_ones, 'require_ticket', e.require_ticket, 'status', e.status,
      'spots_left', case when e.capacity is null then null else greatest(e.capacity - public.event_headcount(e.id, g.id), 0) end)
  )
  from public.guests g
  join public.events e on e.id = g.event_id
  where g.confirmation_token_hash = public.sha256_hex(p_link_token)
    and e.status <> 'archived';
$$;

create or replace function public.update_rsvp(p_link_token text, p_status public.rsvp_status, p_participants jsonb default '[]'::jsonb)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  g public.guests;
  ev public.events;
  n int;
  spots int;
begin
  select * into g from public.guests where confirmation_token_hash = public.sha256_hex(p_link_token);
  if not found then
    raise exception 'NOT_FOUND';
  end if;
  select * into ev from public.events where id = g.event_id for update;
  if ev.status <> 'published' then
    raise exception 'NOT_FOUND';
  end if;
  if not ev.allow_guest_edits then
    raise exception 'EDITS_NOT_ALLOWED';
  end if;
  if now() > coalesce(ev.rsvp_deadline, ev.starts_at) then
    raise exception 'RSVP_CLOSED';
  end if;

  n := public.rsvp_check_party(ev, p_status, p_participants);

  if p_status = 'accepted' and ev.capacity is not null then
    spots := ev.capacity - public.event_headcount(ev.id, g.id);
    if 1 + n > spots then
      raise exception 'EVENT_FULL:%', greatest(spots, 0);
    end if;
  end if;

  update public.guests set status = p_status, responded_at = now() where id = g.id;
  perform public.rsvp_write_party(g.id, p_link_token, p_status, case when p_status = 'accepted' then p_participants else '[]'::jsonb end);
  return g.confirmation_code;
end;
$$;

-- Internal helpers stay private; the three entry points are for everyone.
revoke execute on function public.sha256_hex(text) from public, anon, authenticated;
revoke execute on function public.event_headcount(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.new_confirmation_code(uuid) from public, anon, authenticated;
revoke execute on function public.rsvp_write_party(uuid, text, public.rsvp_status, jsonb) from public, anon, authenticated;
revoke execute on function public.rsvp_check_party(public.events, public.rsvp_status, jsonb) from public, anon, authenticated;

grant execute on function public.event_spots_left(text) to anon, authenticated;
grant execute on function public.submit_rsvp(text, text, public.rsvp_status, text, text, text, text, jsonb) to anon, authenticated;
grant execute on function public.get_rsvp(text) to anon, authenticated;
grant execute on function public.update_rsvp(text, public.rsvp_status, jsonb) to anon, authenticated;
