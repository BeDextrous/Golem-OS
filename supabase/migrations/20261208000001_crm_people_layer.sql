-- People / relationship layer on top of the existing public.crm table (Monica-style).
--
-- crm already is the people table (name, company, email, pillar, last_contact_date, archived_at), so this
-- extends it instead of adding a parallel `people` table:
--   1. crm gets a few person-level columns (birthday, cadence, next touch, how met, who introduced them).
--   2. crm_interactions: dated log per person (replaces the free-text interaction_log going forward).
--      kind 'life_event' covers moves, new jobs, weddings, etc.
--   3. crm_relationships: typed person-to-person links, stored once with an explicit inverse type.
--   4. crm_reminders: one-off or yearly dates (birthdays, "check in after the raise closes").
--   5. A trigger keeps crm.last_contact_date and crm.next_touch_date current from the interaction log.
--
-- Additive and backward compatible: only nullable columns and new tables. crm.interaction_log is left
-- in place, not migrated. Pillar values follow the existing set (life, dextrous, work, palette).

begin;

-- 1) crm: person-level columns ------------------------------------------------------------------------------
alter table public.crm add column if not exists contact_type   text;      -- e.g. lead, client, colleague, friend, family
alter table public.crm add column if not exists phone          text;
alter table public.crm add column if not exists birthday       date;      -- year optional in practice; store 1900 if unknown
alter table public.crm add column if not exists how_met        text;
alter table public.crm add column if not exists introduced_by  bigint references public.crm(id) on delete set null;
alter table public.crm add column if not exists cadence_days   integer check (cadence_days is null or cadence_days > 0);
alter table public.crm add column if not exists next_touch_date date;
alter table public.crm add column if not exists archived_at    timestamptz;

create index if not exists crm_next_touch_idx on public.crm(user_id, next_touch_date)
  where archived_at is null and next_touch_date is not null;
create index if not exists crm_introduced_by_idx on public.crm(introduced_by);

-- 2) interactions -------------------------------------------------------------------------------------------
create table if not exists public.crm_interactions (
  id           bigserial primary key,
  user_id      uuid not null references auth.users(id) on delete cascade,
  person_id    bigint not null references public.crm(id) on delete cascade,
  kind         text not null default 'note'
                 check (kind in ('call','email','meeting','message','note','gift','life_event')),
  occurred_on  date not null default current_date,
  summary      text not null,
  details      text,
  source       text,                      -- e.g. 'manual', 'capture', 'calendar', 'gmail'
  source_ref   text,                      -- external id for idempotent imports
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists crm_interactions_person_idx on public.crm_interactions(person_id, occurred_on desc);
create index if not exists crm_interactions_user_idx   on public.crm_interactions(user_id);
create unique index if not exists crm_interactions_source_uidx
  on public.crm_interactions(user_id, source, source_ref) where source_ref is not null;

-- 3) relationships (one row per pair; inverse type stored alongside) -------------------------------------
create table if not exists public.crm_relationships (
  id            bigserial primary key,
  user_id       uuid not null references auth.users(id) on delete cascade,
  person_id     bigint not null references public.crm(id) on delete cascade,
  related_id    bigint not null references public.crm(id) on delete cascade,
  rel_type      text not null,            -- how related_id relates to person_id, e.g. 'friend', 'parent', 'colleague'
  inverse_type  text not null,            -- how person_id relates to related_id, e.g. 'friend', 'child', 'colleague'
  created_at    timestamptz not null default now(),
  check (person_id <> related_id),
  unique (person_id, related_id, rel_type)
);
create index if not exists crm_relationships_person_idx  on public.crm_relationships(person_id);
create index if not exists crm_relationships_related_idx on public.crm_relationships(related_id);

-- Both directions as rows, so the UI can query "everyone connected to person X" with one filter.
create or replace view public.crm_relationships_both
with (security_invoker = true) as
  select user_id, person_id, related_id, rel_type, id as relationship_id from public.crm_relationships
  union all
  select user_id, related_id as person_id, person_id as related_id, inverse_type as rel_type, id as relationship_id
    from public.crm_relationships;

-- 4) reminders ----------------------------------------------------------------------------------------------
create table if not exists public.crm_reminders (
  id            bigserial primary key,
  user_id       uuid not null references auth.users(id) on delete cascade,
  person_id     bigint not null references public.crm(id) on delete cascade,
  title         text not null,
  due_date      date not null,
  recurrence    text not null default 'once' check (recurrence in ('once','yearly','monthly')),
  done_at       timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists crm_reminders_due_idx on public.crm_reminders(user_id, due_date)
  where done_at is null;
create index if not exists crm_reminders_person_idx on public.crm_reminders(person_id);

-- 5) keep last_contact_date / next_touch_date current ------------------------------------------------------
-- Life events and notes do not count as contact; calls, emails, meetings and messages do.
create or replace function public.crm_refresh_contact_dates(p_person_id bigint)
returns void language plpgsql as $$
declare
  last_dt date;
begin
  select max(occurred_on) into last_dt
    from public.crm_interactions
   where person_id = p_person_id
     and kind in ('call','email','meeting','message');

  update public.crm c
     set last_contact_date = coalesce(last_dt, c.last_contact_date),
         next_touch_date   = case
                               when c.cadence_days is not null and last_dt is not null
                                 then last_dt + c.cadence_days
                               else c.next_touch_date
                             end
   where c.id = p_person_id;
end $$;

create or replace function public.crm_interactions_after_change()
returns trigger language plpgsql as $$
begin
  if tg_op in ('INSERT','UPDATE') then
    perform public.crm_refresh_contact_dates(new.person_id);
  end if;
  if tg_op in ('UPDATE','DELETE') and (tg_op = 'DELETE' or old.person_id is distinct from new.person_id) then
    perform public.crm_refresh_contact_dates(old.person_id);
  end if;
  return null;
end $$;

drop trigger if exists crm_interactions_refresh on public.crm_interactions;
create trigger crm_interactions_refresh
  after insert or update or delete on public.crm_interactions
  for each row execute function public.crm_interactions_after_change();

-- updated_at triggers (function already exists in schema.sql) ------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['crm_interactions','crm_reminders'] loop
    execute format('drop trigger if exists %I_set_updated_at on public.%I', t, t);
    execute format(
      'create trigger %I_set_updated_at before update on public.%I
         for each row execute function public.set_updated_at()', t, t);
  end loop;
end $$;

-- RLS: owner-only CRUD, same pattern as the rest of the schema -----------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['crm_interactions','crm_relationships','crm_reminders'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "owner_select" on public.%I', t);
    execute format('drop policy if exists "owner_insert" on public.%I', t);
    execute format('drop policy if exists "owner_update" on public.%I', t);
    execute format('drop policy if exists "owner_delete" on public.%I', t);
    execute format('create policy "owner_select" on public.%I for select using (auth.uid() = user_id)', t);
    execute format('create policy "owner_insert" on public.%I for insert with check (auth.uid() = user_id)', t);
    execute format('create policy "owner_update" on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
    execute format('create policy "owner_delete" on public.%I for delete using (auth.uid() = user_id)', t);
  end loop;
end $$;

-- Grants: signed-in role only (new Supabase projects start with no default privileges) -------------------------
revoke all on public.crm_interactions, public.crm_relationships, public.crm_reminders,
              public.crm_relationships_both from anon;

grant select, insert, update, delete
  on public.crm_interactions, public.crm_relationships, public.crm_reminders
  to authenticated;
grant select on public.crm_relationships_both to authenticated;

grant usage, select
  on sequence public.crm_interactions_id_seq,
              public.crm_relationships_id_seq,
              public.crm_reminders_id_seq
  to authenticated;

commit;

-- Hardening (applied to prod as a follow-up after the security advisor flagged mutable search_path):
-- pin search_path and keep the helper functions off the public RPC surface. Triggers still fire.
alter function public.crm_refresh_contact_dates(bigint) set search_path = public, pg_temp;
alter function public.crm_interactions_after_change() set search_path = public, pg_temp;
revoke execute on function public.crm_refresh_contact_dates(bigint) from public, anon, authenticated;
revoke execute on function public.crm_interactions_after_change() from public, anon, authenticated;
