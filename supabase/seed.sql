-- seed.sql
-- Sample data so the dashboard shows real numbers: 12 use cases across all
-- 5 departments, with mixed AI tools and statuses, and manager comments on
-- the reviewed ones.
--
-- Before running:
--   1. Migrations 0001 to 0005 have been run (they create the departments).
--   2. The sample employees exist:  node scripts/create-sample-users.mjs
-- Then paste this file into the Supabase SQL Editor and run it.
--
-- Safe to run again: every row has a fixed id, and existing rows are skipped.
-- It runs as the database owner (auth.uid() is null), so the guard trigger
-- lets it set status and manager_comment directly.

do $$
declare
  missing text;
begin
  select string_agg(e.email, ', ') into missing
  from (values
    ('ana.petrovska@sample.local'),
    ('marko.ilievski@sample.local'),
    ('elena.stojanova@sample.local'),
    ('ivan.trajkovski@sample.local'),
    ('sara.nikolova@sample.local')
  ) as e(email)
  where not exists (
    select 1 from auth.users u join public.profiles p on p.id = u.id where u.email = e.email
  );
  if missing is not null then
    raise exception 'Sample users missing: %. Run: node scripts/create-sample-users.mjs', missing;
  end if;
end;
$$;

insert into public.use_cases (
  id, user_id, title, problem, ai_tool, department_id,
  hours_saved_per_week, status, manager_comment, created_at, updated_at
)
select
  v.id::uuid,
  u.id,
  v.title,
  v.problem,
  v.ai_tool,
  d.id,
  v.hours,
  v.status,
  v.comment,
  now() - make_interval(days => v.days_ago),
  now() - make_interval(days => greatest(v.days_ago - v.review_after, 0))
from (values
  -- Sales: Ana Petrovska
  ('5eed0000-0000-4000-8000-000000000001', 'ana.petrovska@sample.local', 'Sales',
   'Drafting follow-up emails after client calls',
   'After each client call I wrote a follow-up email from my notes, which took 10 to 15 minutes each. Now I paste my notes and get a first draft I only need to check and adjust.',
   'ChatGPT', 3, 'In use', 'Great result. Please share your prompt with the rest of the sales team.', 34, 6),
  ('5eed0000-0000-4000-8000-000000000002', 'ana.petrovska@sample.local', 'Sales',
   'Summarising CRM history before client meetings',
   'Before a meeting I read through months of CRM notes. Copilot gives me a one-page summary of open issues, past orders and what we promised.',
   'Copilot', 1.5, 'Testing', 'Try it for two more weeks and note any summaries that miss something.', 12, 3),

  -- Marketing: Marko Ilievski
  ('5eed0000-0000-4000-8000-000000000003', 'marko.ilievski@sample.local', 'Marketing',
   'First drafts of social media posts',
   'Writing a week of LinkedIn and Instagram posts took most of a Monday. I give Claude the campaign brief and tone guide and edit the drafts it writes.',
   'Claude', 4, 'In use', 'Approved. Keep the final check against the tone guide.', 41, 7),
  ('5eed0000-0000-4000-8000-000000000004', 'marko.ilievski@sample.local', 'Marketing',
   'Generating image ideas for campaigns',
   'Using AI image generation to produce visual concepts for campaign mood boards before briefing the designer.',
   'Gemini', 1, 'Rejected', 'The brand team prefers in-house designs for now because of licensing questions.', 27, 4),
  ('5eed0000-0000-4000-8000-000000000005', 'marko.ilievski@sample.local', 'Marketing',
   'Translating product pages into German',
   'Product pages had to wait for an external translator. Claude produces a first translation that a native speaker only reviews.',
   'Claude', 2.5, 'Testing', null, 9, 2),

  -- Finance: Elena Stojanova
  ('5eed0000-0000-4000-8000-000000000006', 'elena.stojanova@sample.local', 'Finance',
   'Explaining budget variances in plain language',
   'Department heads ask why actuals differ from budget. I paste the variance table and get a short plain-language explanation to send with the monthly report.',
   'Claude', 2, 'In use', 'Department heads say the reports are much clearer now.', 52, 10),
  ('5eed0000-0000-4000-8000-000000000007', 'elena.stojanova@sample.local', 'Finance',
   'Checking invoice exports for duplicates',
   'Idea: let Copilot in Excel flag possible duplicate or mistyped invoices before the weekly payment run, instead of checking them by hand.',
   'Copilot', 3, 'Idea', null, 5, 0),

  -- HR: Ivan Trajkovski
  ('5eed0000-0000-4000-8000-000000000008', 'ivan.trajkovski@sample.local', 'HR',
   'Writing job descriptions',
   'Each new opening needed a job description written from scratch. ChatGPT turns the hiring manager''s notes into a structured draft in our template.',
   'ChatGPT', 2, 'In use', 'Good. Make sure every draft goes through the inclusive language check.', 46, 8),
  ('5eed0000-0000-4000-8000-000000000009', 'ivan.trajkovski@sample.local', 'HR',
   'Answering common policy questions',
   'Idea: a Gemini assistant that answers routine questions about leave and expenses from our policy documents, so HR gets fewer repeat emails.',
   'Gemini', 1.5, 'Idea', null, 3, 0),

  -- IT: Sara Nikolova
  ('5eed0000-0000-4000-8000-000000000010', 'sara.nikolova@sample.local', 'IT',
   'Writing and reviewing automation scripts',
   'I use Copilot in the editor to write PowerShell and Python scripts for routine admin tasks, and to review them for mistakes before they run.',
   'Copilot', 5, 'In use', 'Biggest saving so far. Please document the review step.', 60, 12),
  ('5eed0000-0000-4000-8000-000000000011', 'sara.nikolova@sample.local', 'IT',
   'Drafting incident reports',
   'After an outage I paste the timeline and chat log, and Claude drafts the incident report in our format for me to correct.',
   'Claude', 1.5, 'In use', null, 23, 5),
  ('5eed0000-0000-4000-8000-000000000012', 'sara.nikolova@sample.local', 'IT',
   'Summarising long support tickets',
   'Some tickets have 40+ replies. ChatGPT summarises the problem, what was tried and what is still open, so whoever picks it up gets going faster.',
   'ChatGPT', 2, 'Testing', null, 15, 4)
) as v(id, email, department, title, problem, ai_tool, hours, status, comment, days_ago, review_after)
join auth.users u on u.email = v.email
join public.departments d on d.name = v.department
on conflict (id) do nothing;

-- What the dashboard should now include (on top of any other use cases):
select
  count(*) as sample_use_cases,
  count(distinct department_id) as departments,
  sum(hours_saved_per_week) filter (where status = 'In use') as sample_hours_in_use
from public.use_cases
where id::text like '5eed0000-%';
