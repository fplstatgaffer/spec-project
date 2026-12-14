-- rls_checks.sql
-- Runs the spec's security checks as real users, then rolls everything back.
-- Paste into the Supabase SQL editor and run. Every row should say passed = true.
--
-- Before the first run:
--   1. Authentication > Users > Add user, create three users
--      (tick "Auto Confirm User"), for example:
--        employee.a@test.local, employee.b@test.local, manager@test.local
--   2. Table Editor > profiles: set role = 'manager' on the manager user.
--   3. Put the three emails below if you used different ones.

create temp table if not exists rls_test_results (
  step       int,
  check_name text,
  passed  boolean,
  detail  text
);
truncate rls_test_results;

do $$
declare
  -- >>> edit these if your test users have other emails <<<
  email_a   text := 'employee.a@test.local';
  email_b   text := 'employee.b@test.local';
  email_mgr text := 'manager@test.local';

  emp_a uuid; emp_b uuid; mgr uuid; dept uuid;
  uc_a uuid; uc_b uuid;
  n int; s text; c text;
  results jsonb := '[]';
begin
  select id into emp_a from auth.users where email = email_a;
  select id into emp_b from auth.users where email = email_b;
  select id into mgr   from auth.users where email = email_mgr;
  if emp_a is null or emp_b is null or mgr is null then
    raise exception 'Create the three test users first (see the top of this file)';
  end if;
  if not exists (select 1 from public.profiles where id = mgr and role = 'manager') then
    raise exception 'Set role = ''manager'' on % in the profiles table first', email_mgr;
  end if;
  select id into dept from public.departments order by name limit 1;

  -- Everything inside this block is rolled back at the end.
  begin
    execute 'set local role authenticated';

    -- ===== Employee B creates a use case =====
    perform set_config('request.jwt.claims',
      json_build_object('sub', emp_b, 'role', 'authenticated')::text, true);
    insert into public.use_cases (title, problem, ai_tool, department_id, hours_saved_per_week)
    values ('Test B', 'Test problem B', 'Claude', dept, 2)
    returning id into uc_b;

    -- ===== Employee A =====
    perform set_config('request.jwt.claims',
      json_build_object('sub', emp_a, 'role', 'authenticated')::text, true);

    insert into public.use_cases
      (title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment)
    values ('Test A', 'Test problem A', 'ChatGPT', dept, 3, 'In use', 'self-approved')
    returning id, status, manager_comment into uc_a, s, c;
    results := results || jsonb_build_object(
      'check', 'Employee insert is forced to status Idea, no comment',
      'passed', s = 'Idea' and c is null,
      'detail', format('status=%s, comment=%s', s, coalesce(c, 'null')));

    select count(*) into n from public.use_cases where id = uc_b;
    results := results || jsonb_build_object(
      'check', 'Employee cannot read another user''s use case',
      'passed', n = 0, 'detail', n || ' row(s) visible');

    select count(*) into n from public.profiles where id = emp_b;
    results := results || jsonb_build_object(
      'check', 'Employee cannot read another user''s profile',
      'passed', n = 0, 'detail', n || ' row(s) visible');

    begin
      update public.use_cases set status = 'In use' where id = uc_a;
      results := results || jsonb_build_object(
        'check', 'Employee cannot change own status',
        'passed', false, 'detail', 'update succeeded');
    exception when others then
      results := results || jsonb_build_object(
        'check', 'Employee cannot change own status',
        'passed', true, 'detail', sqlerrm);
    end;

    begin
      update public.use_cases set manager_comment = 'hi' where id = uc_a;
      results := results || jsonb_build_object(
        'check', 'Employee cannot change own manager_comment',
        'passed', false, 'detail', 'update succeeded');
    exception when others then
      results := results || jsonb_build_object(
        'check', 'Employee cannot change own manager_comment',
        'passed', true, 'detail', sqlerrm);
    end;

    begin
      update public.profiles set role = 'manager' where id = emp_a;
      results := results || jsonb_build_object(
        'check', 'Employee cannot change own role',
        'passed', false, 'detail', 'update succeeded');
    exception when others then
      results := results || jsonb_build_object(
        'check', 'Employee cannot change own role',
        'passed', true, 'detail', sqlerrm);
    end;

    begin
      insert into public.use_cases (user_id, title, problem, ai_tool, department_id)
      values (emp_b, 'Fake', 'Fake', 'Other', dept);
      results := results || jsonb_build_object(
        'check', 'Employee cannot create a use case as someone else',
        'passed', false, 'detail', 'insert succeeded');
    exception when others then
      results := results || jsonb_build_object(
        'check', 'Employee cannot create a use case as someone else',
        'passed', true, 'detail', sqlerrm);
    end;

    update public.use_cases set title = 'Hacked' where id = uc_b;
    get diagnostics n = row_count;
    results := results || jsonb_build_object(
      'check', 'Employee cannot edit another user''s use case',
      'passed', n = 0, 'detail', n || ' row(s) updated');

    delete from public.use_cases where id = uc_b;
    get diagnostics n = row_count;
    results := results || jsonb_build_object(
      'check', 'Employee cannot delete another user''s use case',
      'passed', n = 0, 'detail', n || ' row(s) deleted');

    update public.use_cases set title = 'Test A edited', hours_saved_per_week = 4 where id = uc_a;
    get diagnostics n = row_count;
    results := results || jsonb_build_object(
      'check', 'Employee can edit own use case',
      'passed', n = 1, 'detail', n || ' row(s) updated');

    select count(*) into n from public.departments;
    results := results || jsonb_build_object(
      'check', 'Employee can read departments',
      'passed', n > 0, 'detail', n || ' department(s)');

    -- ===== Manager =====
    perform set_config('request.jwt.claims',
      json_build_object('sub', mgr, 'role', 'authenticated')::text, true);

    select count(*) into n from public.use_cases where id in (uc_a, uc_b);
    results := results || jsonb_build_object(
      'check', 'Manager can read all use cases',
      'passed', n = 2, 'detail', n || ' of 2 visible');

    select count(*) into n from public.profiles where id in (emp_a, emp_b);
    results := results || jsonb_build_object(
      'check', 'Manager can read all profiles (author names)',
      'passed', n = 2, 'detail', n || ' of 2 visible');

    update public.use_cases set status = 'Testing', manager_comment = 'Looks good' where id = uc_b;
    get diagnostics n = row_count;
    results := results || jsonb_build_object(
      'check', 'Manager can change status and comment',
      'passed', n = 1, 'detail', n || ' row(s) updated');

    begin
      update public.use_cases set title = 'Manager edit' where id = uc_b;
      results := results || jsonb_build_object(
        'check', 'Manager cannot edit other fields of another user''s use case',
        'passed', false, 'detail', 'update succeeded');
    exception when others then
      results := results || jsonb_build_object(
        'check', 'Manager cannot edit other fields of another user''s use case',
        'passed', true, 'detail', sqlerrm);
    end;

    delete from public.use_cases where id = uc_b;
    get diagnostics n = row_count;
    results := results || jsonb_build_object(
      'check', 'Manager cannot delete another user''s use case',
      'passed', n = 0, 'detail', n || ' row(s) deleted');

    begin
      update public.profiles set role = 'employee' where id = mgr;
      results := results || jsonb_build_object(
        'check', 'Manager cannot change own role from the app',
        'passed', false, 'detail', 'update succeeded');
    exception when others then
      results := results || jsonb_build_object(
        'check', 'Manager cannot change own role from the app',
        'passed', true, 'detail', sqlerrm);
    end;

    -- ===== Employee B sees the manager's review =====
    perform set_config('request.jwt.claims',
      json_build_object('sub', emp_b, 'role', 'authenticated')::text, true);
    select status, manager_comment into s, c from public.use_cases where id = uc_b;
    results := results || jsonb_build_object(
      'check', 'Employee sees the new status and comment',
      'passed', s = 'Testing' and c = 'Looks good',
      'detail', format('status=%s, comment=%s', s, coalesce(c, 'null')));

    -- ===== Not logged in (anon) =====
    execute 'set local role anon';
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);

    select count(*) into n from public.departments;
    results := results || jsonb_build_object(
      'check', 'Visitor (not logged in) can read departments',
      'passed', n > 0, 'detail', n || ' department(s)');

    select count(*) into n from public.use_cases;
    results := results || jsonb_build_object(
      'check', 'Visitor (not logged in) cannot read use cases',
      'passed', n = 0, 'detail', n || ' row(s) visible');

    select count(*) into n from public.profiles;
    results := results || jsonb_build_object(
      'check', 'Visitor (not logged in) cannot read profiles',
      'passed', n = 0, 'detail', n || ' row(s) visible');

    raise exception using errcode = 'TSTRB', message = 'rollback test data';
  exception when others then
    if sqlstate <> 'TSTRB' then
      results := results || jsonb_build_object(
        'check', 'Unexpected error, checks stopped here',
        'passed', false, 'detail', sqlerrm);
    end if;
  end;

  insert into rls_test_results (step, check_name, passed, detail)
  select ord, r ->> 'check', (r ->> 'passed')::boolean, r ->> 'detail'
  from jsonb_array_elements(results) with ordinality as t(r, ord);
end;
$$;

select * from rls_test_results order by step;
