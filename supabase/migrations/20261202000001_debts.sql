-- Debts: one row per account you owe on (cards, fixed loans, student loans).
-- Feeds the Life finances debt tracker. Same owner-only RLS as every other table,
-- plus the tightened grants used for google_connections (no anon, no TRUNCATE).
-- Reversible: archived_at hides a row without deleting it.

create table if not exists public.debts (
  id               bigserial primary key,
  user_id          uuid not null references auth.users(id) on delete cascade,
  pillar           text not null default 'life' check (pillar in ('life', 'dextrous', 'palette')),
  name             text not null,
  kind             text not null default 'credit_card' check (kind in ('credit_card', 'fixed_loan', 'student_loan', 'other')),
  lender           text,
  balance          numeric(14,2) not null default 0 check (balance >= 0),
  apr              numeric(6,3) check (apr >= 0 and apr <= 100),
  min_payment      numeric(14,2) check (min_payment >= 0),
  credit_limit     numeric(14,2) check (credit_limit >= 0),
  due_day          smallint check (due_day between 1 and 31),
  status           text not null default 'active' check (status in ('active', 'paid_off')),
  balance_as_of    date,
  source           text,
  notes            text,
  archived_at      timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists debts_user_idx on public.debts(user_id);
create index if not exists debts_user_active_idx on public.debts(user_id) where archived_at is null;

drop trigger if exists debts_set_updated_at on public.debts;
create trigger debts_set_updated_at before update on public.debts
  for each row execute function public.set_updated_at();

alter table public.debts enable row level security;

drop policy if exists "owner_select" on public.debts;
drop policy if exists "owner_insert" on public.debts;
drop policy if exists "owner_update" on public.debts;
drop policy if exists "owner_delete" on public.debts;
create policy "owner_select" on public.debts for select using (auth.uid() = user_id);
create policy "owner_insert" on public.debts for insert with check (auth.uid() = user_id);
create policy "owner_update" on public.debts for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner_delete" on public.debts for delete using (auth.uid() = user_id);

grant select, insert, update, delete on public.debts to authenticated;
grant usage, select on sequence public.debts_id_seq to authenticated;
revoke all on public.debts from anon;
revoke truncate, references, trigger on public.debts from authenticated;
revoke all on sequence public.debts_id_seq from anon;
