-- Morning brief: one row per day, written by the scheduled "GOLEMS Morning Brief" Claude task
-- via the Supabase connector, rendered on the home page and at /brief.
-- payload is a versioned JSON document (see golem-os-web/lib/brief/types.ts for the shape).
-- Same owner-only RLS and tightened grants as finance_briefs.

create table if not exists public.morning_briefs (
  id            bigserial primary key,
  user_id       uuid not null references auth.users(id) on delete cascade,
  brief_date    date not null,
  payload       jsonb not null,
  source        text not null default 'claude_scheduled',
  archived_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, brief_date)
);
create index if not exists morning_briefs_user_date_idx
  on public.morning_briefs(user_id, brief_date desc) where archived_at is null;

drop trigger if exists morning_briefs_set_updated_at on public.morning_briefs;
create trigger morning_briefs_set_updated_at before update on public.morning_briefs
  for each row execute function public.set_updated_at();

alter table public.morning_briefs enable row level security;

drop policy if exists "owner_select" on public.morning_briefs;
drop policy if exists "owner_insert" on public.morning_briefs;
drop policy if exists "owner_update" on public.morning_briefs;
drop policy if exists "owner_delete" on public.morning_briefs;
create policy "owner_select" on public.morning_briefs for select using (auth.uid() = user_id);
create policy "owner_insert" on public.morning_briefs for insert with check (auth.uid() = user_id);
create policy "owner_update" on public.morning_briefs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner_delete" on public.morning_briefs for delete using (auth.uid() = user_id);

grant select, insert, update, delete on public.morning_briefs to authenticated;
grant usage, select on sequence public.morning_briefs_id_seq to authenticated;
revoke all on public.morning_briefs from anon;
revoke truncate, references, trigger on public.morning_briefs from authenticated;
revoke all on sequence public.morning_briefs_id_seq from anon;
