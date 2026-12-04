-- Finance briefs: notes the "Finance Minister" Claude project publishes into Golems
-- (via the Supabase connector) so the Life / Dextrous finances pages can show them.
-- Same owner-only RLS and tightened grants as debts. Reversible: archived_at hides a row.

create table if not exists public.finance_briefs (
  id            bigserial primary key,
  user_id       uuid not null references auth.users(id) on delete cascade,
  pillar        text not null default 'life' check (pillar in ('life', 'dextrous', 'palette')),
  title         text not null,
  body          text not null default '',
  kind          text not null default 'brief' check (kind in ('brief', 'recommendation', 'alert', 'plan')),
  period        text,
  source        text not null default 'finance_minister',
  archived_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists finance_briefs_user_pillar_idx
  on public.finance_briefs(user_id, pillar, created_at desc) where archived_at is null;

drop trigger if exists finance_briefs_set_updated_at on public.finance_briefs;
create trigger finance_briefs_set_updated_at before update on public.finance_briefs
  for each row execute function public.set_updated_at();

alter table public.finance_briefs enable row level security;

drop policy if exists "owner_select" on public.finance_briefs;
drop policy if exists "owner_insert" on public.finance_briefs;
drop policy if exists "owner_update" on public.finance_briefs;
drop policy if exists "owner_delete" on public.finance_briefs;
create policy "owner_select" on public.finance_briefs for select using (auth.uid() = user_id);
create policy "owner_insert" on public.finance_briefs for insert with check (auth.uid() = user_id);
create policy "owner_update" on public.finance_briefs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner_delete" on public.finance_briefs for delete using (auth.uid() = user_id);

grant select, insert, update, delete on public.finance_briefs to authenticated;
grant usage, select on sequence public.finance_briefs_id_seq to authenticated;
revoke all on public.finance_briefs from anon;
revoke truncate, references, trigger on public.finance_briefs from authenticated;
revoke all on sequence public.finance_briefs_id_seq from anon;
