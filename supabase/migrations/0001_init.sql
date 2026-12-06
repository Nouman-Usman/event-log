-- Replycard Phase 1: hosts, events, schedule, RSVPs. RLS on everything.
-- Guests never touch these tables directly: RSVP writes go through a server route (service role).

create extension if not exists citext;

create type event_status as enum ('draft', 'published', 'completed');
create type attendance as enum ('yes', 'no', 'maybe');

create function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- hosts ------------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create function handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- events -----------------------------------------------------------------
create table events (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references profiles on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 3 and 60),
  title text not null check (length(title) between 1 and 120),
  description text not null default '' check (length(description) <= 5000),
  cover_image_url text,
  theme text not null default 'classic' check (theme in ('classic', 'garden', 'midnight', 'sunset')),
  status event_status not null default 'draft',
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  timezone text not null,                       -- IANA name; validated in the app
  venue_name text not null default '',
  venue_address text not null default '',
  maps_url text check (maps_url is null or maps_url ~* '^https?://'),
  venue_image_url text,
  parking_info text not null default '',
  accessibility_info text not null default '',
  rsvp_deadline timestamptz,
  rsvps_closed boolean not null default false,  -- host's manual close
  max_party_size int not null default 4 check (max_party_size between 1 and 20),
  contact_name text not null default '',
  contact_email text not null default '',
  contact_phone text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (rsvp_deadline is null or rsvp_deadline <= ends_at)
);
create index on events (host_id);
create trigger events_updated before update on events for each row execute function set_updated_at();

create table event_schedules (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events on delete cascade,
  title text not null check (length(title) between 1 and 120),
  description text not null default '' check (length(description) <= 500),
  start_time time not null,                     -- wall-clock time in the event's timezone
  position int not null default 0
);
create index on event_schedules (event_id, start_time, position);

-- RSVPs ------------------------------------------------------------------
-- Status and party size are separate: 'no' always has party_size 0.
create table event_rsvps (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events on delete cascade,
  full_name text not null check (length(full_name) between 1 and 120),
  email citext not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  phone text check (phone is null or length(phone) <= 30),
  attendance attendance not null,
  party_size int not null default 1 check (party_size between 0 and 20),
  dietary text[] not null default '{}'
    check (dietary <@ array['vegetarian','vegan','halal','gluten-free','dairy-free','nut-allergy','other']),
  dietary_other text check (dietary_other is null or length(dietary_other) <= 300),
  notes text check (notes is null or length(notes) <= 1000),
  edit_token uuid not null default gen_random_uuid() unique,  -- lets a guest update their own RSVP
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, email),                                    -- one RSVP per email per event
  check ((attendance = 'no' and party_size = 0) or (attendance <> 'no' and party_size >= 1))
);
create trigger rsvps_updated before update on event_rsvps for each row execute function set_updated_at();

create table rsvp_guests (
  id uuid primary key default gen_random_uuid(),
  rsvp_id uuid not null references event_rsvps on delete cascade,
  name text not null check (length(name) between 1 and 120)
);
create index on rsvp_guests (rsvp_id);

-- RLS --------------------------------------------------------------------
alter table profiles enable row level security;
alter table events enable row level security;
alter table event_schedules enable row level security;
alter table event_rsvps enable row level security;
alter table rsvp_guests enable row level security;

create policy "own profile" on profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "host manages own events" on events for all to authenticated
  using (host_id = (select auth.uid())) with check (host_id = (select auth.uid()));
create policy "anyone reads published events" on events for select to anon, authenticated
  using (status = 'published');

create policy "host manages own schedule" on event_schedules for all to authenticated
  using (exists (select 1 from events e where e.id = event_id and e.host_id = (select auth.uid())))
  with check (exists (select 1 from events e where e.id = event_id and e.host_id = (select auth.uid())));
create policy "anyone reads published schedule" on event_schedules for select to anon, authenticated
  using (exists (select 1 from events e where e.id = event_id and e.status = 'published'));

-- RSVPs and guests: host can read/edit/delete; inserts happen only via service role (bypasses RLS).
create policy "host reads rsvps" on event_rsvps for select to authenticated
  using (exists (select 1 from events e where e.id = event_id and e.host_id = (select auth.uid())));
create policy "host edits rsvps" on event_rsvps for update to authenticated
  using (exists (select 1 from events e where e.id = event_id and e.host_id = (select auth.uid())))
  with check (exists (select 1 from events e where e.id = event_id and e.host_id = (select auth.uid())));
create policy "host deletes rsvps" on event_rsvps for delete to authenticated
  using (exists (select 1 from events e where e.id = event_id and e.host_id = (select auth.uid())));

create policy "host reads guests" on rsvp_guests for select to authenticated
  using (exists (select 1 from event_rsvps r join events e on e.id = r.event_id
                 where r.id = rsvp_id and e.host_id = (select auth.uid())));
create policy "host edits guests" on rsvp_guests for all to authenticated
  using (exists (select 1 from event_rsvps r join events e on e.id = r.event_id
                 where r.id = rsvp_id and e.host_id = (select auth.uid())))
  with check (exists (select 1 from event_rsvps r join events e on e.id = r.event_id
                 where r.id = rsvp_id and e.host_id = (select auth.uid())));

-- edit_token is a guest secret: hosts must not read it.
revoke select (edit_token) on event_rsvps from authenticated, anon;

-- Live dashboard updates (RLS applies to realtime, so hosts only receive their own events' RSVPs).
alter publication supabase_realtime add table event_rsvps;

-- backfill profiles for auth users that existed before this migration
insert into profiles (id, display_name)
select id, split_part(email, '@', 1) from auth.users on conflict do nothing;
