-- ANFGC Ottawa leadership calendar: tables and access rules.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again: it only creates what is missing and replaces the policies.

-- Who may change roles and meetings, and read sign-ups.
-- Add an admin: create them under Authentication → Users, then
--   insert into public.admins (email) values ('person@example.com');
create table if not exists public.admins (
  email text primary key check (email = lower(email))
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where email = lower(auth.jwt() ->> 'email'));
$$;

-- Roles people subscribe as. The id is in subscribers' calendar links: never change it.
create table if not exists public.roles (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{0,39}$' and id not in ('everyone', 'leaders')),
  label text not null check (length(label) between 1 and 120),
  leader boolean not null default false,       -- also gets "All leaders" meetings
  show_on_form boolean not null default true,  -- offered on the sign-up form
  sort integer not null default 0
);

-- Meetings. The site builds the .ics feeds from these rows.
create table if not exists public.meetings (
  uid text primary key,
  title text not null check (length(title) between 1 and 300),
  location text not null default '',
  description text not null default '',
  url text not null default '',
  all_day boolean not null default false,
  start_date date not null,
  start_time time,
  end_date date not null,                      -- inclusive for all-day meetings
  end_time time,
  tz text not null default 'America/Toronto',  -- IANA zone, or FLOAT
  rrule text not null default '',              -- e.g. FREQ=MONTHLY;BYDAY=3SA; empty = no repeat
  alarm_minutes integer,                       -- reminder before start; null = none
  status text not null default 'CONFIRMED' check (status in ('CONFIRMED', 'TENTATIVE', 'CANCELLED')),
  transp text not null default 'OPAQUE' check (transp in ('OPAQUE', 'TRANSPARENT')),
  organizer_name text not null default '',
  organizer_email text not null default '',
  audience text[] not null default '{}',       -- 'everyone', 'leaders' and/or role ids
  sort integer not null default 0,
  updated_at timestamptz not null default now()
);

-- Sign-ups from the public form.
create table if not exists public.signups (
  id bigint generated always as identity primary key,
  name text not null check (length(name) between 1 and 120),
  ministry text not null check (length(ministry) between 1 and 120),
  roles text[] not null default '{}' check (cardinality(roles) <= 20),
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;
alter table public.roles enable row level security;
alter table public.meetings enable row level security;
alter table public.signups enable row level security;

drop policy if exists "admins see admins" on public.admins;
create policy "admins see admins" on public.admins for select to authenticated using (public.is_admin());

drop policy if exists "anyone reads roles" on public.roles;
drop policy if exists "admins change roles" on public.roles;
create policy "anyone reads roles" on public.roles for select using (true);
create policy "admins change roles" on public.roles for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "anyone reads meetings" on public.meetings;
drop policy if exists "admins change meetings" on public.meetings;
create policy "anyone reads meetings" on public.meetings for select using (true);
create policy "admins change meetings" on public.meetings for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "anyone signs up" on public.signups;
drop policy if exists "admins read signups" on public.signups;
create policy "anyone signs up" on public.signups for insert to anon, authenticated with check (true);
create policy "admins read signups" on public.signups for select to authenticated using (public.is_admin());

grant select on public.roles, public.meetings to anon, authenticated;
grant insert, update, delete on public.roles, public.meetings to authenticated;
grant insert on public.signups to anon, authenticated;
grant select on public.signups, public.admins to authenticated;
