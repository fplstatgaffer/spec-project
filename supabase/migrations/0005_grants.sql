-- 0005_grants.sql
-- Table privileges for the API roles. Newer Supabase projects no longer grant
-- these on new tables automatically, so they are stated here explicitly.
-- GRANTs decide whether a role may touch a table at all; RLS policies
-- (0003) and guard triggers (0002) still decide which rows and columns.

-- Visitors (not logged in): only the department list, for the sign-up form.
grant select on public.departments to anon;

-- Logged-in users.
grant select on public.departments to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.use_cases to authenticated;
grant execute on function public.is_manager() to authenticated;
