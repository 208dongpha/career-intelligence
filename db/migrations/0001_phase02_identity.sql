-- Phase 02 local/synthetic identity, settings and durable update claims.
-- This is an additive local PostgreSQL migration, not a production Supabase
-- migration. It creates only the minimal entities used by the Phase 02 Worker.

create schema if not exists app;

create table if not exists app.users (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  status text not null default 'active' check (status in ('active', 'deleted'))
);

create table if not exists app.telegram_subjects (
  bot_id bigint not null check (bot_id > 0),
  telegram_user_id bigint not null check (telegram_user_id > 0),
  user_id uuid not null references app.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (bot_id, telegram_user_id),
  unique (bot_id, user_id)
);

create table if not exists app.user_settings (
  user_id uuid primary key references app.users(id) on delete cascade,
  locale text not null default 'en' check (locale in ('en', 'vi')),
  onboarding_status text not null default 'pending'
    check (onboarding_status in ('pending', 'in_progress', 'skipped', 'completed')),
  onboarding_step text not null default 'welcome'
    check (onboarding_step in ('welcome', 'locale', 'preferences', 'done')),
  preferences jsonb not null default '{}'::jsonb
    check (jsonb_typeof(preferences) = 'object'),
  updated_at timestamptz not null default now()
);

create table if not exists app.update_claims (
  bot_id bigint not null check (bot_id > 0),
  owner_user_id uuid not null references app.users(id) on delete cascade,
  telegram_update_id bigint not null check (telegram_update_id > 0),
  status text not null default 'processing'
    check (status in ('processing', 'completed', 'failed')),
  attempt_count integer not null default 1 check (attempt_count > 0),
  lease_token uuid not null default gen_random_uuid(),
  lease_expires_at timestamptz not null,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  primary key (bot_id, owner_user_id, telegram_update_id)
);

-- Keep replay safe if an earlier local draft created the table without the
-- fencing column. A fresh database already has it from the create above.
alter table app.update_claims
  add column if not exists lease_token uuid not null default gen_random_uuid();

create index if not exists update_claims_lease_idx
  on app.update_claims (status, lease_expires_at);

-- Default-deny for non-owner roles. Backend ownership checks remain mandatory;
-- no production RLS policy or service-role isolation is claimed in Phase 02.
alter table app.users enable row level security;
alter table app.telegram_subjects enable row level security;
alter table app.user_settings enable row level security;
alter table app.update_claims enable row level security;
