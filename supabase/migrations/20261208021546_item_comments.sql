-- Free-form "Comments" box at the bottom of every item drawer.
-- One nullable text column on each table the app edits through ItemDrawer.
-- Additive only: existing rows get NULL, no data changes. Table-level grants
-- and owner-only RLS already cover new columns.

alter table public.tasks            add column if not exists comments text;
alter table public.finances         add column if not exists comments text;
alter table public.debts            add column if not exists comments text;
alter table public.goals            add column if not exists comments text;
alter table public.objectives       add column if not exists comments text;
alter table public.invoices         add column if not exists comments text;
alter table public.reading          add column if not exists comments text;
alter table public.health_entries   add column if not exists comments text;
alter table public.links            add column if not exists comments text;
alter table public.job_applications add column if not exists comments text;
alter table public.crm              add column if not exists comments text;
alter table public.target_companies add column if not exists comments text;
alter table public.clients          add column if not exists comments text;
alter table public.knowledge_items  add column if not exists comments text;
alter table public.projects         add column if not exists comments text;
