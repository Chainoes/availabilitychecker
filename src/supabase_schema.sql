-- ============================================================
-- SUPABASE SCHEMA — run this in your Supabase SQL Editor
-- ============================================================

-- Users table (extends Supabase auth or standalone)
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text unique not null,
  password_hash text not null,
  role text not null default 'student' check (role in ('admin', 'student')),
  created_at timestamptz default now()
);

-- Settings table (one row, admin-managed)
create table if not exists settings (
  id int primary key default 1,
  interval_minutes int not null default 60 check (interval_minutes in (30, 60)),
  updated_at timestamptz default now()
);

insert into settings (id, interval_minutes) values (1, 60)
  on conflict (id) do nothing;

-- Availabilities table
create table if not exists availabilities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  day text not null check (day in ('Mon','Tue','Wed','Thu','Fri','Sat','Sun')),
  time_slot text not null,   -- e.g. "09:00"
  created_at timestamptz default now(),
  unique(user_id, day, time_slot)
);

-- Indexes
create index if not exists idx_avail_user on availabilities(user_id);
create index if not exists idx_avail_day_slot on availabilities(day, time_slot);

-- RLS: disable for service-role key usage (backend handles auth)
alter table users disable row level security;
alter table settings disable row level security;
alter table availabilities disable row level security;
