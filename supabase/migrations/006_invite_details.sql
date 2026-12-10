-- 006: Richer invites — dress code, program, links, photo gallery, "who's coming",
-- and the host's own RSVP questions (answered once per RSVP or by every guest).
-- Run after 005_team.sql. Safe to run more than once.

-- ---------------------------------------------------------------------------
-- Event fields
-- ---------------------------------------------------------------------------
alter table public.events add column if not exists dress_code text;
alter table public.events add column if not exists schedule jsonb not null default '[]'::jsonb;      -- [{time, title}]
alter table public.events add column if not exists links jsonb not null default '[]'::jsonb;         -- [{kind, label, url}]
alter table public.events add column if not exists gallery jsonb not null default '[]'::jsonb;       -- [{path, w, h}]
alter table public.events add column if not exists show_guest_list boolean not null default false;
alter table public.events add column if not exists rsvp_questions jsonb not null default '[]'::jsonb; -- [{id, label, type, options, required, per_person}]

alter table public.guests add column if not exists answers jsonb not null default '{}'::jsonb;
alter table public.guest_participants add column if not exists answers jsonb not null default '{}'::jsonb;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'events_details_shape_check') then
    alter table public.events add constraint events_details_shape_check check (
      jsonb_typeof(schedule) = 'array' and jsonb_array_length(schedule) <= 20
      and jsonb_typeof(links) = 'array' and jsonb_array_length(links) <= 6
      and jsonb_typeof(gallery) = 'array' and jsonb_array_length(gallery) <= 8
      and jsonb_typeof(rsvp_questions) = 'array' and jsonb_array_length(rsvp_questions) <= 8
      and (dress_code is null or length(dress_code) <= 200)
    );
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Answers: keep only real questions, valid choices and short text; check required ones.
-- ---------------------------------------------------------------------------
create or replace function public.rsvp_clean_answers(p_questions jsonb, p_answers jsonb, p_per_person boolean)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  q jsonb;
  raw text;
  val text;
  result jsonb := '{}'::jsonb;
begin
  for q in select * from jsonb_array_elements(coalesce(p_questions, '[]'::jsonb)) loop
    continue when coalesce((q ->> 'per_person')::boolean, false) is distinct from p_per_person;
    raw := nullif(trim(coalesce(p_answers ->> (q ->> 'id'), '')), '');
    val := null;
    if raw is not null then
      case q ->> 'type'
        when 'choice' then
          if exists (select 1 from jsonb_array_elements_text(coalesce(q -> 'options', '[]'::jsonb)) o where o = raw) then
            val := raw;
          end if;
        when 'yesno' then
          if lower(raw) in ('yes', 'true') then val := 'yes';
          elsif lower(raw) in ('no', 'false') then val := 'no';
          end if;
        else
          val := left(raw, 500);
      end case;
    end if;
    if val is null and coalesce((q ->> 'required')::boolean, false) then
      raise exception 'ANSWER_REQUIRED:%', left(q ->> 'label', 120);
    end if;
    if val is not null then
      result := result || jsonb_build_object(q ->> 'id', val);
    end if;
  end loop;
  return result;
end;
$$;

-- ---------------------------------------------------------------------------
-- RSVP functions, now with answers (replace the versions from migration 003)
-- ---------------------------------------------------------------------------
drop function if exists public.rsvp_write_party(uuid, text, public.rsvp_status, jsonb);
drop function if exists public.submit_rsvp(text, text, public.rsvp_status, text, text, text, text, jsonb);
drop function if exists public.update_rsvp(text, public.rsvp_status, jsonb);

-- (Re)write plus-ones, ticket hashes and answers for a guest.
create or replace function public.rsvp_write_party(
  p_guest_id uuid, p_link_token text, p_status public.rsvp_status, p_participants jsonb, p_answers jsonb, p_questions jsonb
)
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
      set ticket_token_hash = public.sha256_hex(public.sha256_hex(p_link_token || ':' || p_guest_id::text)),
          answers = public.rsvp_clean_answers(p_questions, p_answers, false)
                    || public.rsvp_clean_answers(p_questions, p_answers, true)
      where id = p_guest_id;

    for item in select * from jsonb_array_elements(coalesce(p_participants, '[]'::jsonb)) loop
      -- clock_timestamp(): each plus-one gets its own time, so they always come back in the order entered.
      insert into public.guest_participants (guest_id, first_name, last_name, answers, created_at)
      values (p_guest_id, left(trim(item ->> 'first_name'), 80), coalesce(left(trim(item ->> 'last_name'), 80), ''),
              public.rsvp_clean_answers(p_questions, coalesce(item -> 'answers', '{}'::jsonb), true), clock_timestamp())
      returning id into pid;
      update public.guest_participants
        set ticket_token_hash = public.sha256_hex(public.sha256_hex(p_link_token || ':' || pid::text))
        where id = pid;
    end loop;
  else
    -- Not coming: no tickets; keep only the once-per-RSVP answers that aren't required (e.g. a message).
    update public.guests
      set ticket_token_hash = null,
          answers = public.rsvp_clean_answers(
            (select coalesce(jsonb_agg(q || '{"required": false}'::jsonb), '[]'::jsonb)
               from jsonb_array_elements(coalesce(p_questions, '[]'::jsonb)) q),
            p_answers, false)
      where id = p_guest_id;
  end if;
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
  p_participants jsonb default '[]'::jsonb,
  p_answers jsonb default '{}'::jsonb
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

  perform public.rsvp_write_party(new_id, p_link_token, p_status,
    case when p_status = 'accepted' then p_participants else '[]'::jsonb end, coalesce(p_answers, '{}'::jsonb), ev.rsvp_questions);
  return code;
end;
$$;

create or replace function public.update_rsvp(
  p_link_token text, p_status public.rsvp_status, p_participants jsonb default '[]'::jsonb, p_answers jsonb default '{}'::jsonb
)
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
  perform public.rsvp_write_party(g.id, p_link_token, p_status,
    case when p_status = 'accepted' then p_participants else '[]'::jsonb end, coalesce(p_answers, '{}'::jsonb), ev.rsvp_questions);
  return g.confirmation_code;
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
      'status', g.status, 'confirmation_code', g.confirmation_code, 'responded_at', g.responded_at,
      'answers', g.answers),
    'participants', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'first_name', p.first_name, 'last_name', p.last_name, 'answers', p.answers) order by p.created_at, p.id)
      from public.guest_participants p where p.guest_id = g.id), '[]'::jsonb),
    'event', jsonb_build_object(
      'title', e.title, 'slug', e.slug, 'description', e.description, 'starts_at', e.starts_at, 'ends_at', e.ends_at,
      'timezone', e.timezone, 'venue_name', e.venue_name, 'venue_address', e.venue_address,
      'rsvp_deadline', e.rsvp_deadline, 'allow_guest_edits', e.allow_guest_edits, 'allow_plus_ones', e.allow_plus_ones,
      'max_plus_ones', e.max_plus_ones, 'require_ticket', e.require_ticket, 'status', e.status,
      'rsvp_questions', e.rsvp_questions, 'dress_code', e.dress_code,
      'spots_left', case when e.capacity is null then null else greatest(e.capacity - public.event_headcount(e.id, g.id), 0) end)
  )
  from public.guests g
  join public.events e on e.id = g.event_id
  where g.confirmation_token_hash = public.sha256_hex(p_link_token)
    and e.status <> 'archived';
$$;

-- "Who's coming", only when the host turns it on: first name + last initial, nothing else.
create or replace function public.event_public_attendees(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with ev as (select id from public.events where slug = p_slug and status = 'published' and show_guest_list),
  people as (
    select g.first_name, g.last_name, g.responded_at as at, 0 as ord
    from public.guests g join ev on ev.id = g.event_id where g.status = 'accepted'
    union all
    select p.first_name, p.last_name, g.responded_at, 1
    from public.guest_participants p join public.guests g on g.id = p.guest_id join ev on ev.id = g.event_id
    where g.status = 'accepted'
  )
  select case when not exists (select 1 from ev) then null else jsonb_build_object(
    'count', (select count(*) from people),
    'names', coalesce((select jsonb_agg(n) from (
      select trim(first_name || case when coalesce(last_name, '') <> '' then ' ' || left(last_name, 1) || '.' else '' end) as n
      from people order by at, ord limit 200) x), '[]'::jsonb)
  ) end;
$$;

revoke execute on function public.rsvp_clean_answers(jsonb, jsonb, boolean) from public, anon, authenticated;
revoke execute on function public.rsvp_write_party(uuid, text, public.rsvp_status, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.submit_rsvp(text, text, public.rsvp_status, text, text, text, text, jsonb, jsonb) to anon, authenticated;
grant execute on function public.update_rsvp(text, public.rsvp_status, jsonb, jsonb) to anon, authenticated;
grant execute on function public.get_rsvp(text) to anon, authenticated;
grant execute on function public.event_public_attendees(text) to anon, authenticated;
