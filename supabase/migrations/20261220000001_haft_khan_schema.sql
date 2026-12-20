-- Haft-Khan Rostam (هفت‌خوان رستم) — Optional Online Backend Schema
-- Offline-first architecture: zero forced login required to play.
-- Security-hardened Postgres schema with explicit least-privilege GRANTs and strict RLS.

-- 1) Updated-at trigger helper (SECURITY INVOKER, locked search_path)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2) Player Cloud Saves
create table if not exists public.player_saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'پهلوان گمنام' check (char_length(display_name) between 2 and 32),
  unlocked_level integer not null default 1 check (unlocked_level between 1 and 175),
  total_stars integer not null default 0 check (total_stars between 0 and 525),
  coins integer not null default 200 check (coins >= 0),
  gear_khan integer not null default 1 check (gear_khan between 1 and 7),
  noshdaru integer not null default 2 check (noshdaru >= 0),
  simorgh_feathers integer not null default 2 check (simorgh_feathers >= 0),
  endless_best_wave integer not null default 0 check (endless_best_wave >= 0),
  save_payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_player_saves_updated_at on public.player_saves;
create trigger trg_player_saves_updated_at
  before update on public.player_saves
  for each row execute function public.set_updated_at();

alter table public.player_saves enable row level security;

drop policy if exists "player_saves_select_own" on public.player_saves;
create policy "player_saves_select_own"
  on public.player_saves for select
  to authenticated
  using ( (select auth.uid()) = user_id );

drop policy if exists "player_saves_insert_own" on public.player_saves;
create policy "player_saves_insert_own"
  on public.player_saves for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

drop policy if exists "player_saves_update_own" on public.player_saves;
create policy "player_saves_update_own"
  on public.player_saves for update
  to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

-- 3) Public Leaderboard (Hall of Heroes — تالار پهلوانان)
create table if not exists public.leaderboard_entries (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'پهلوان گمنام' check (char_length(display_name) between 2 and 32),
  total_stars integer not null default 0 check (total_stars between 0 and 525),
  highest_level integer not null default 1 check (highest_level between 1 and 175),
  endless_best_wave integer not null default 0 check (endless_best_wave >= 0),
  updated_at timestamptz not null default now()
);

create index if not exists idx_leaderboard_rank
  on public.leaderboard_entries (total_stars desc, endless_best_wave desc, highest_level desc);

drop trigger if exists trg_leaderboard_updated_at on public.leaderboard_entries;
create trigger trg_leaderboard_updated_at
  before update on public.leaderboard_entries
  for each row execute function public.set_updated_at();

alter table public.leaderboard_entries enable row level security;

drop policy if exists "leaderboard_select_public" on public.leaderboard_entries;
create policy "leaderboard_select_public"
  on public.leaderboard_entries for select
  to anon, authenticated
  using ( true );

drop policy if exists "leaderboard_insert_own" on public.leaderboard_entries;
create policy "leaderboard_insert_own"
  on public.leaderboard_entries for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

drop policy if exists "leaderboard_update_own" on public.leaderboard_entries;
create policy "leaderboard_update_own"
  on public.leaderboard_entries for update
  to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

-- 4) Verified Store Purchase Receipts (Cafe Bazaar & Myket)
-- Client can ONLY read its own verified receipts. All INSERT/UPDATE/DELETE
-- MUST happen strictly server-side via the Edge Function using service_role.
create table if not exists public.purchase_receipts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  store text not null check (store in ('cafebazaar', 'myket')),
  product_sku text not null,
  purchase_token text not null,
  order_id text,
  coins_granted integer not null default 0 check (coins_granted >= 0),
  noshdaru_granted integer not null default 0 check (noshdaru_granted >= 0),
  feathers_granted integer not null default 0 check (feathers_granted >= 0),
  verified_at timestamptz not null default now(),
  constraint uq_store_purchase_token unique (store, purchase_token)
);

create index if not exists idx_purchase_receipts_user_id
  on public.purchase_receipts (user_id, verified_at desc);

alter table public.purchase_receipts enable row level security;

drop policy if exists "receipts_select_own" on public.purchase_receipts;
create policy "receipts_select_own"
  on public.purchase_receipts for select
  to authenticated
  using ( (select auth.uid()) = user_id );

-- 5) Explicit least-privilege GRANTs
revoke all on public.player_saves from anon, authenticated;
revoke all on public.leaderboard_entries from anon, authenticated;
revoke all on public.purchase_receipts from anon, authenticated;

grant select, insert, update on public.player_saves to authenticated;
grant select on public.leaderboard_entries to anon, authenticated;
grant insert, update on public.leaderboard_entries to authenticated;
grant select on public.purchase_receipts to authenticated;
