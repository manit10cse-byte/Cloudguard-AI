-- ============================================================
-- CloudGuard AI — Supabase Database Schema
-- Run this entire file in: Supabase Dashboard → SQL Editor
-- ============================================================

-- ── 1. PROFILES ──────────────────────────────────────────────
-- Extends auth.users with app-level metadata.
-- Automatically created when a user signs up (via trigger below).
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  role        text default 'analyst' check (role in ('analyst', 'admin', 'observer')),
  avatar_url  text,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- ── 2. CHAT SESSIONS ─────────────────────────────────────────
create table if not exists public.chat_sessions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  title       text not null default 'New Chat',
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- ── 3. CHAT MESSAGES ─────────────────────────────────────────
create table if not exists public.chat_messages (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.chat_sessions(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  role        text not null check (role in ('user', 'assistant', 'system')),
  content     text not null,
  created_at  timestamptz default now()
);

-- ── 4. SAVED ALERTS ──────────────────────────────────────────
create table if not exists public.saved_alerts (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  alert_type    text not null check (alert_type in ('cloudburst','flood','landslide','extreme_rain','wind','custom')),
  title         text not null,
  location      text,
  latitude      double precision,
  longitude     double precision,
  severity      text not null check (severity in ('LOW','MODERATE','HIGH','EXTREME')),
  risk_score    integer check (risk_score between 0 and 100),
  description   text,
  weather_data  jsonb,
  source        text default 'AI_ESTIMATE' check (source in ('OFFICIAL','AI_ESTIMATE','DEMO')),
  is_resolved   boolean default false,
  saved_at      timestamptz default now(),
  resolved_at   timestamptz
);

-- ── INDEXES ───────────────────────────────────────────────────
create index if not exists idx_chat_sessions_user    on public.chat_sessions(user_id);
create index if not exists idx_chat_messages_session on public.chat_messages(session_id);
create index if not exists idx_saved_alerts_user     on public.saved_alerts(user_id);
create index if not exists idx_saved_alerts_severity on public.saved_alerts(severity);

-- ── AUTO-UPDATE updated_at ────────────────────────────────────
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

create or replace trigger trg_chat_sessions_updated_at
  before update on public.chat_sessions
  for each row execute function public.handle_updated_at();

-- ── AUTO-CREATE PROFILE ON SIGNUP ─────────────────────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;

create or replace trigger trg_on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

alter table public.profiles      enable row level security;
alter table public.chat_sessions enable row level security;
alter table public.chat_messages enable row level security;
alter table public.saved_alerts  enable row level security;

-- PROFILES
create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

-- CHAT SESSIONS
create policy "Users can view own chat sessions"
  on public.chat_sessions for select using (auth.uid() = user_id);
create policy "Users can create chat sessions"
  on public.chat_sessions for insert with check (auth.uid() = user_id);
create policy "Users can update own chat sessions"
  on public.chat_sessions for update using (auth.uid() = user_id);
create policy "Users can delete own chat sessions"
  on public.chat_sessions for delete using (auth.uid() = user_id);

-- CHAT MESSAGES
create policy "Users can view own messages"
  on public.chat_messages for select using (auth.uid() = user_id);
create policy "Users can insert own messages"
  on public.chat_messages for insert with check (auth.uid() = user_id);
create policy "Users can delete own messages"
  on public.chat_messages for delete using (auth.uid() = user_id);

-- SAVED ALERTS
create policy "Users can view own alerts"
  on public.saved_alerts for select using (auth.uid() = user_id);
create policy "Users can create alerts"
  on public.saved_alerts for insert with check (auth.uid() = user_id);
create policy "Users can update own alerts"
  on public.saved_alerts for update using (auth.uid() = user_id);
create policy "Users can delete own alerts"
  on public.saved_alerts for delete using (auth.uid() = user_id);
