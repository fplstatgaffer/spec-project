-- 0003_rls_policies.sql
-- Row Level Security on every table. Anything not allowed here is denied.
-- auth.uid() and is_manager() are wrapped in (select ...) so Postgres
-- evaluates them once per query instead of once per row.

alter table public.departments enable row level security;
alter table public.profiles    enable row level security;
alter table public.use_cases   enable row level security;

-- ---------------------------------------------------------------------------
-- departments: readable by everyone, including the sign-up page (anon).
-- Only names like "Sales", nothing sensitive. No writes from the app.
-- ---------------------------------------------------------------------------
create policy "Anyone can read departments"
  on public.departments for select
  to anon, authenticated
  using (true);

-- ---------------------------------------------------------------------------
-- profiles: own row, or all rows for managers (author names on Review).
-- Inserts come only from the sign-up trigger. No deletes from the app.
-- Role changes are blocked by the profiles_guard_role trigger.
-- ---------------------------------------------------------------------------
create policy "Users read own profile, managers read all"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or (select public.is_manager()));

create policy "Users update own profile"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- use_cases
-- Column rules (status, manager_comment, author) are enforced by the
-- use_cases_guard_columns trigger.
-- ---------------------------------------------------------------------------
create policy "Users read own use cases, managers read all"
  on public.use_cases for select
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_manager()));

create policy "Users create own use cases"
  on public.use_cases for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users update own use cases, managers update all"
  on public.use_cases for update
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_manager()))
  with check (user_id = (select auth.uid()) or (select public.is_manager()));

create policy "Users delete own use cases"
  on public.use_cases for delete
  to authenticated
  using (user_id = (select auth.uid()));
