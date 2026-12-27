-- Prompt Cards Supabase Schema, RLS Policies, Allow-List & 30-Day Trash Auto-Purge
-- Run this SQL in your Supabase Dashboard -> SQL Editor.
-- Replace OWNER_EMAIL_1 and OWNER_EMAIL_2 below with your actual allowed email addresses
-- (do NOT commit your real emails to Git).

create extension if not exists pgcrypto;
create extension if not exists pg_cron;

-- 1. Allowed emails (only emails in this table can sign in or access the library)
create table if not exists public.allowed_emails (
  email text primary key check (email = lower(trim(email))),
  created_at timestamptz not null default now()
);

alter table public.allowed_emails enable row level security;

-- Users cannot list or modify allowed_emails from the browser.
-- Seed placeholders (replace directly inside Supabase SQL Editor):
insert into public.allowed_emails (email)
values
  (lower(trim('OWNER_EMAIL_1'))),
  (lower(trim('OWNER_EMAIL_2')))
on conflict (email) do nothing;

-- Helper function: checks whether the current authenticated JWT email is allow-listed
create or replace function public.is_allowed_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.allowed_emails
    where email = lower(trim(coalesce(auth.jwt() ->> 'email', '')))
  );
$$;

revoke all on function public.is_allowed_user() from public;
grant execute on function public.is_allowed_user() to authenticated;

-- 2. Server-only rate-limit state for OTP send & verify (keyed by IP and email)
create table if not exists public.auth_rate_limits (
  bucket_key text primary key,
  failed_attempts integer not null default 0,
  lock_stage integer not null default 0,
  locked_until timestamptz,
  last_sent_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.auth_rate_limits enable row level security;
-- No RLS policies added intentionally: only the service role (Edge Function) can access this table.

-- 3. Shared categories table (side + name is unique)
create table if not exists public.categories (
  side text not null check (side in ('frontend', 'backend')),
  name text not null check (length(trim(name)) > 0),
  sort_order integer not null default 0,
  sub_categories text[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (side, name)
);

alter table public.categories enable row level security;

create policy "Allow-listed users can read categories"
  on public.categories for select
  to authenticated
  using (public.is_allowed_user());

create policy "Allow-listed users can insert categories"
  on public.categories for insert
  to authenticated
  with check (public.is_allowed_user());

create policy "Allow-listed users can update categories"
  on public.categories for update
  to authenticated
  using (public.is_allowed_user())
  with check (public.is_allowed_user());

create policy "Allow-listed users can delete categories"
  on public.categories for delete
  to authenticated
  using (public.is_allowed_user());

-- 4. Shared cards table (soft delete via deleted_at; purged after 30 days)
create table if not exists public.cards (
  id text primary key,
  label text not null check (length(trim(label)) > 0),
  prompt text not null check (length(trim(prompt)) > 0),
  effect text not null default '',
  side text not null check (side in ('frontend', 'backend')),
  type text not null check (type in ('default', 'on-demand', 'optional')),
  category text not null check (length(trim(category)) > 0),
  sub_category text not null check (length(trim(sub_category)) > 0),
  sort_order integer not null default 0,
  deleted_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists idx_cards_deleted_at on public.cards (deleted_at);
create index if not exists idx_cards_sort_order on public.cards (sort_order) where deleted_at is null;

alter table public.cards enable row level security;

create policy "Allow-listed users can read cards"
  on public.cards for select
  to authenticated
  using (public.is_allowed_user());

create policy "Allow-listed users can insert cards"
  on public.cards for insert
  to authenticated
  with check (public.is_allowed_user());

create policy "Allow-listed users can update cards"
  on public.cards for update
  to authenticated
  using (public.is_allowed_user())
  with check (public.is_allowed_user());

create policy "Allow-listed users can delete cards"
  on public.cards for delete
  to authenticated
  using (public.is_allowed_user());

-- 5. Shared collections & many-to-many card memberships
create table if not exists public.collections (
  id text primary key,
  title text not null check (length(trim(title)) > 0),
  description text not null default '',
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.collections enable row level security;

create policy "Allow-listed users can read collections"
  on public.collections for select
  to authenticated
  using (public.is_allowed_user());

create policy "Allow-listed users can insert collections"
  on public.collections for insert
  to authenticated
  with check (public.is_allowed_user());

create policy "Allow-listed users can update collections"
  on public.collections for update
  to authenticated
  using (public.is_allowed_user())
  with check (public.is_allowed_user());

create policy "Allow-listed users can delete collections"
  on public.collections for delete
  to authenticated
  using (public.is_allowed_user());

create table if not exists public.collection_cards (
  collection_id text not null references public.collections(id) on delete cascade,
  card_id text not null references public.cards(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (collection_id, card_id)
);

alter table public.collection_cards enable row level security;

create policy "Allow-listed users can read collection_cards"
  on public.collection_cards for select
  to authenticated
  using (public.is_allowed_user());

create policy "Allow-listed users can insert collection_cards"
  on public.collection_cards for insert
  to authenticated
  with check (public.is_allowed_user());

create policy "Allow-listed users can delete collection_cards"
  on public.collection_cards for delete
  to authenticated
  using (public.is_allowed_user());

-- 6. Shared library metadata (e.g., last backup timestamp)
create table if not exists public.library_meta (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.library_meta enable row level security;

create policy "Allow-listed users can read library_meta"
  on public.library_meta for select
  to authenticated
  using (public.is_allowed_user());

create policy "Allow-listed users can upsert library_meta"
  on public.library_meta for insert
  to authenticated
  with check (public.is_allowed_user());

create policy "Allow-listed users can update library_meta"
  on public.library_meta for update
  to authenticated
  using (public.is_allowed_user())
  with check (public.is_allowed_user());

-- 7. Scheduled purge job: permanently delete cards in Trash older than 30 days
create or replace function public.purge_expired_deleted_cards()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  removed_count integer;
begin
  delete from public.cards
  where deleted_at is not null
    and deleted_at <= now() - interval '30 days';
  get diagnostics removed_count = row_count;
  return removed_count;
end;
$$;

revoke all on function public.purge_expired_deleted_cards() from public;

-- Schedule daily run at 03:15 UTC (unschedule existing job if re-running migration)
select cron.unschedule('purge-deleted-prompt-cards')
where exists (
  select 1 from cron.job where jobname = 'purge-deleted-prompt-cards'
);

select cron.schedule(
  'purge-deleted-prompt-cards',
  '15 3 * * *',
  $$select public.purge_expired_deleted_cards();$$
);
