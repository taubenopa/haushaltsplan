-- Haushaltsplan: einmal im Supabase "SQL Editor" ausführen.
-- Jede Person hat genau eine Zeile mit ihrem kompletten Plan (als JSON).

create table if not exists public.plans (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Zeilen-Sicherheit: jeder sieht und ändert nur seine eigenen Daten.
alter table public.plans enable row level security;

drop policy if exists "plans_select_own" on public.plans;
drop policy if exists "plans_insert_own" on public.plans;
drop policy if exists "plans_update_own" on public.plans;
drop policy if exists "plans_delete_own" on public.plans;

create policy "plans_select_own" on public.plans
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "plans_insert_own" on public.plans
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "plans_update_own" on public.plans
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "plans_delete_own" on public.plans
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Nur angemeldete Nutzer dürfen überhaupt an die Tabelle, Gäste (anon) gar nicht.
revoke all on public.plans from anon;
grant select, insert, update, delete on public.plans to authenticated;
