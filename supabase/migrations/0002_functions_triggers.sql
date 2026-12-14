-- 0002_functions_triggers.sql
-- Helper function, sign-up trigger, updated_at trigger and column guards.
--
-- auth.uid() is null when SQL runs from the Supabase dashboard (SQL editor,
-- table editor). The guards let those changes through, which is how the
-- manager role is set by hand. Requests from the app always have a user id.

-- ---------------------------------------------------------------------------
-- is_manager(): true if the logged-in user has role 'manager'.
-- security definer so RLS policies can call it without recursing on profiles.
-- ---------------------------------------------------------------------------
create or replace function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'manager'
  );
$$;

-- ---------------------------------------------------------------------------
-- handle_new_user(): create a profile for every new auth user.
-- Reads full_name and department_id from the sign-up metadata.
-- The role is ALWAYS 'employee', whatever the client sends.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  dept uuid;
begin
  begin
    dept := nullif(new.raw_user_meta_data ->> 'department_id', '')::uuid;
  exception when invalid_text_representation then
    dept := null;
  end;

  if dept is not null
     and not exists (select 1 from public.departments where id = dept) then
    dept := null;
  end if;

  insert into public.profiles (id, full_name, department_id, role)
  values (
    new.id,
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(new.email, '@', 1)
    ),
    dept,
    'employee'
  );

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- set_updated_at(): keep use_cases.updated_at current on every change.
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger use_cases_set_updated_at
  before update on public.use_cases
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- guard_use_case_columns(): column-level rules that RLS cannot express.
--   INSERT by a non-manager: status is forced to 'Idea', comment to null.
--   UPDATE by anyone: user_id and created_at cannot change.
--   UPDATE by a non-manager: changing status or manager_comment is an error.
--   UPDATE by a manager on someone else's row: only status and
--     manager_comment may change.
-- ---------------------------------------------------------------------------
create or replace function public.guard_use_case_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return new;  -- dashboard / SQL editor
  end if;

  if tg_op = 'INSERT' then
    if not public.is_manager() then
      new.status := 'Idea';
      new.manager_comment := null;
    end if;
    return new;
  end if;

  -- UPDATE
  if new.user_id is distinct from old.user_id then
    raise exception 'The author of a use case cannot be changed'
      using errcode = '42501';
  end if;
  new.created_at := old.created_at;

  if not public.is_manager() then
    if new.status is distinct from old.status
       or new.manager_comment is distinct from old.manager_comment then
      raise exception 'Only managers can change status or manager_comment'
        using errcode = '42501';
    end if;
  elsif old.user_id <> auth.uid() then
    if new.title is distinct from old.title
       or new.problem is distinct from old.problem
       or new.ai_tool is distinct from old.ai_tool
       or new.department_id is distinct from old.department_id
       or new.hours_saved_per_week is distinct from old.hours_saved_per_week then
      raise exception 'Managers can only change status and manager_comment on other users'' use cases'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

create trigger use_cases_guard_columns
  before insert or update on public.use_cases
  for each row execute function public.guard_use_case_columns();

-- ---------------------------------------------------------------------------
-- guard_profile_role(): nobody can change a role from the app.
-- Set the manager role by hand in the Supabase dashboard.
-- ---------------------------------------------------------------------------
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return new;  -- dashboard / SQL editor
  end if;

  if new.role is distinct from old.role then
    raise exception 'The role cannot be changed from the app'
      using errcode = '42501';
  end if;
  new.created_at := old.created_at;

  return new;
end;
$$;

create trigger profiles_guard_role
  before update on public.profiles
  for each row execute function public.guard_profile_role();
