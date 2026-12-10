-- 004: Invitation design (picture, layout, color, font), link preview, custom link names.
-- Run after 003_public_rsvp.sql. Safe to run more than once.

-- ---------------------------------------------------------------------------
-- Design fields on events
-- ---------------------------------------------------------------------------
alter table public.events add column if not exists cover_image_path text;
alter table public.events add column if not exists og_image_path text;
alter table public.events add column if not exists cover_width integer;
alter table public.events add column if not exists cover_height integer;
alter table public.events add column if not exists cover_layout text not null default 'overlay';
alter table public.events add column if not exists theme_color text;
alter table public.events add column if not exists title_font text not null default 'modern';
alter table public.events add column if not exists preview_show_location boolean not null default true;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'events_cover_layout_check') then
    alter table public.events add constraint events_cover_layout_check check (cover_layout in ('overlay', 'above', 'image_only'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'events_theme_color_check') then
    alter table public.events add constraint events_theme_color_check check (theme_color is null or theme_color ~ '^#[0-9a-f]{6}$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'events_title_font_check') then
    alter table public.events add constraint events_title_font_check check (title_font in ('modern', 'elegant', 'script', 'playful', 'bold'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'events_cover_size_check') then
    alter table public.events add constraint events_cover_size_check check (
      (cover_width is null or cover_width between 1 and 4000) and (cover_height is null or cover_height between 1 and 4000));
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Custom link names: an old name keeps working (printed QR codes, shared messages)
-- ---------------------------------------------------------------------------
create table if not exists public.event_slug_aliases (
  slug text primary key,
  event_id uuid not null references public.events(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.event_slug_aliases enable row level security;
-- No policies: only the functions below touch this table.

create or replace function public.track_event_slug()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.slug is distinct from old.slug then
    if exists (select 1 from public.event_slug_aliases a where a.slug = new.slug and a.event_id <> new.id) then
      raise exception 'SLUG_TAKEN';
    end if;
    -- Moving back to an earlier name: it is the live name again, not an alias.
    delete from public.event_slug_aliases where slug = new.slug and event_id = new.id;
    insert into public.event_slug_aliases (slug, event_id) values (old.slug, new.id) on conflict (slug) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists events_track_slug on public.events;
create trigger events_track_slug
  before update of slug on public.events
  for each row execute function public.track_event_slug();

create or replace function public.guard_new_event_slug()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.event_slug_aliases a where a.slug = new.slug) then
    raise exception 'SLUG_TAKEN';
  end if;
  return new;
end;
$$;

drop trigger if exists events_guard_new_slug on public.events;
create trigger events_guard_new_slug
  before insert on public.events
  for each row execute function public.guard_new_event_slug();

-- Old name → current name, only for published events. Safe for the public.
create or replace function public.resolve_event_slug(p_slug text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select e.slug from public.event_slug_aliases a
  join public.events e on e.id = a.event_id
  where a.slug = p_slug and e.status = 'published';
$$;

-- Is a link name free? (for the editor; true when it already belongs to this event)
create or replace function public.event_slug_available(p_slug text, p_event_id uuid default null)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from public.events where slug = p_slug and id is distinct from p_event_id)
     and not exists (select 1 from public.event_slug_aliases where slug = p_slug and event_id is distinct from p_event_id);
$$;

revoke execute on function public.track_event_slug() from public, anon, authenticated;
revoke execute on function public.guard_new_event_slug() from public, anon, authenticated;
grant execute on function public.resolve_event_slug(text) to anon, authenticated;
revoke execute on function public.event_slug_available(text, uuid) from public, anon;
grant execute on function public.event_slug_available(text, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Picture storage (Supabase Storage). Public to read, so invite pages and WhatsApp
-- previews can show it; only the event's owner/admins can add, change or remove files.
-- Files live at <event id>/<random name>. Pictures arrive already resized by the app.
-- ---------------------------------------------------------------------------
create or replace function public.try_uuid(v text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return v::uuid;
exception when others then
  return null;
end;
$$;

do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('event-covers', 'event-covers', true, 3145728, array['image/webp', 'image/jpeg'])
    on conflict (id) do update
      set public = true, file_size_limit = 3145728, allowed_mime_types = array['image/webp', 'image/jpeg'];

    -- Removing a file needs read access as well as delete access.
    drop policy if exists "Event managers can see cover files" on storage.objects;
    create policy "Event managers can see cover files" on storage.objects for select to authenticated
      using (bucket_id = 'event-covers' and public.is_event_manager(public.try_uuid((storage.foldername(name))[1])));

    drop policy if exists "Event managers can upload covers" on storage.objects;
    create policy "Event managers can upload covers" on storage.objects for insert to authenticated
      with check (bucket_id = 'event-covers' and public.is_event_manager(public.try_uuid((storage.foldername(name))[1])));

    drop policy if exists "Event managers can change covers" on storage.objects;
    create policy "Event managers can change covers" on storage.objects for update to authenticated
      using (bucket_id = 'event-covers' and public.is_event_manager(public.try_uuid((storage.foldername(name))[1])));

    drop policy if exists "Event managers can delete covers" on storage.objects;
    create policy "Event managers can delete covers" on storage.objects for delete to authenticated
      using (bucket_id = 'event-covers' and public.is_event_manager(public.try_uuid((storage.foldername(name))[1])));
  end if;
end $$;
