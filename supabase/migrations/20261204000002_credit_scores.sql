-- Credit scores: there is no bureau feed into Golems, so scores are entered by hand
-- (or by the Finance Minister through the Supabase connector) from wherever Max checks
-- them (Credit Karma, a card app, a lender pull). One row per reading so the dashboard
-- can show the trend. Same owner-only RLS and tightened grants as finance_briefs.

create table if not exists public.credit_scores (
  id            bigserial primary key,
  user_id       uuid not null references auth.users(id) on delete cascade,
  pillar        text not null default 'life' check (pillar in ('life', 'dextrous', 'palette')),
  score         integer not null check (score between 0 and 1000),
  bureau        text,
  model         text,
  as_of         date not null default current_date,
  source        text,
  notes         text,
  archived_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists credit_scores_user_pillar_idx
  on public.credit_scores(user_id, pillar, as_of desc) where archived_at is null;

drop trigger if exists credit_scores_set_updated_at on public.credit_scores;
create trigger credit_scores_set_updated_at before update on public.credit_scores
  for each row execute function public.set_updated_at();

alter table public.credit_scores enable row level security;

drop policy if exists "owner_select" on public.credit_scores;
drop policy if exists "owner_insert" on public.credit_scores;
drop policy if exists "owner_update" on public.credit_scores;
drop policy if exists "owner_delete" on public.credit_scores;
create policy "owner_select" on public.credit_scores for select using (auth.uid() = user_id);
create policy "owner_insert" on public.credit_scores for insert with check (auth.uid() = user_id);
create policy "owner_update" on public.credit_scores for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner_delete" on public.credit_scores for delete using (auth.uid() = user_id);

grant select, insert, update, delete on public.credit_scores to authenticated;
grant usage, select on sequence public.credit_scores_id_seq to authenticated;
revoke all on public.credit_scores from anon;
revoke truncate, references, trigger on public.credit_scores from authenticated;
revoke all on sequence public.credit_scores_id_seq from anon;
