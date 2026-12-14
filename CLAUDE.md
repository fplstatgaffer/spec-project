# AI Use-Case Tracker

A web app where employees log how they use AI at work and a manager reviews the entries. A dashboard shows hours saved per week by tool and department. This is a graded course project: the full spec is in the project PDF, and the grade is pass/fail on the live Netlify URL.

## Stack

- **Frontend:** Vite + React + Tailwind CSS, with React Router for pages
- **Backend:** Supabase (Postgres, Auth, Row Level Security) through `@supabase/supabase-js`
- **Hosting:** Netlify, which deploys automatically on every merge into `main`
- Everything runs on free tiers. Don't add paid services or a custom backend server.

## Commands

```bash
npm install        # install dependencies
npm run dev        # start the dev server at http://localhost:5173
npm run build      # production build into dist/
npm run preview    # serve the production build locally
npm run lint       # lint
npm test           # dashboard metric tests (node --test, src/**/*.test.js)
```

Run `npm run build` before opening a pull request. `main` must always be deployable.

## Folder structure

```
.claude/skills/<skill-name>/SKILL.md   custom Claude Code skills
netlify.toml                           Netlify build: npm ci && npm run build, publish dist, Node 24
public/_redirects                      SPA fallback for Netlify: "/*  /index.html  200"
src/
  lib/supabase.js                      the one Supabase client
  lib/api.js                           every database query (use cases, departments)
  lib/format.js                        formatHours, formatDate
  lib/dashboard.js (+ .test.js)        pure dashboard metrics and their tests
  components/dashboard.jsx             DashboardCard, HeroStat, StatTile, BarList
  context/AuthContext.jsx              session, profile and role (useAuth)
  components/ui.jsx                    shared Tailwind classes, ErrorMessage, SuccessMessage
  components/                          Layout, Footer, ProtectedRoute, StatusBadge, Spinner, AuthShell
  pages/                               Login, Signup, MyUseCases, UseCaseForm, Review, Dashboard
  constants.js                         AI_TOOLS, STATUSES, GITHUB_URL, DEMO_MANAGER
supabase/
  migrations/                          SQL for schema, triggers, RLS policies (numbered, in order)
  seed.sql                             12 sample use cases, fixed ids 5eed0000-… (departments are seeded in migration 0004)
  tests/rls_checks.sql                 security checks; paste into the SQL editor, every row must pass
scripts/create-sample-users.mjs        signs up the 5 sample employees seed.sql needs (anon key, safe to rerun)
.env.example                           variable names only, no values
```

## Data model

These three tables in Supabase are named by the spec. Don't rename the tables or their columns. Adding columns is allowed.

**departments:** `id` uuid PK, `name` text (Sales, Marketing, Finance, HR, IT)

**profiles:** `id` uuid PK referencing `auth.users`, `full_name` text, `department_id` uuid referencing departments, `role` text (`employee` | `manager`, default `employee`), `created_at` timestamptz default now()

**use_cases:** `id` uuid PK, `user_id` uuid referencing profiles, `title` text required, `problem` text required, `ai_tool` text (`ChatGPT` | `Claude` | `Copilot` | `Gemini` | `Other`), `department_id` uuid referencing departments, `hours_saved_per_week` numeric >= 0, `status` text (`Idea` | `Testing` | `In use` | `Rejected`, default `Idea`), `manager_comment` text, `created_at` timestamptz default now(), `updated_at` timestamptz (set by a trigger on every update)

Put enum-like values in CHECK constraints in the database too. In the frontend, take them from `src/constants.js` only.

## Roles

- **Employee:** every new sign-up gets this role. Can create use cases and read, edit and delete only their own. Can see `status` and `manager_comment` but cannot change them.
- **Manager:** set by hand in the Supabase dashboard and never selectable in the app. Can do everything an employee can, plus read all use cases, filter by status and department, update `status` and `manager_comment`, and see the dashboard.

## Security rules (non-negotiable)

Security lives in the database, not the frontend. Hiding a button is not security.

- RLS is enabled on **every** table.
- Table privileges are granted explicitly (see `0005_grants.sql`). This Supabase project does not grant them on new tables automatically. Any new table needs its own GRANTs for `anon` / `authenticated` as well as RLS policies, or the API returns "permission denied for table".
- Employees: SELECT, INSERT, UPDATE and DELETE only rows where `user_id = auth.uid()`.
- Employees cannot change `status` or `manager_comment`, even on their own rows. RLS works per row, so enforce this with a `BEFORE INSERT OR UPDATE` trigger. On insert it forces `status = 'Idea'` and `manager_comment = null` for non-managers. On update it rejects changes to those columns by non-managers.
- Managers: SELECT all use cases, and UPDATE (status and comment) on any row.
- Profiles are created by an `on auth.users insert` trigger (`security definer`) that always sets `role = 'employee'` and takes `full_name` and `department_id` from the sign-up metadata. Users cannot change their own `role`: enforce this with a trigger or column guard.
- Departments: anyone can SELECT, including visitors who aren't logged in (`anon`), so the sign-up form can show the dropdown. Nobody can write from the app.
- Manager checks use a `security definer` helper function (for example `public.is_manager()`), so policies on `profiles` don't recurse.
- The frontend uses only the anon (publishable) key. The `service_role` key never appears in code, the repo, `.env.example` or Netlify.

Every security change must be testable this way: log in as an employee, then try to read another user's use case and to change your own status. Both must fail.

## Environment variables

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

`.env` is gitignored. `.env.example` is committed with names only. Set the same variables in Netlify site settings.

## Git workflow

- Each feature gets its own branch: `feature/auth`, `feature/use-case-form`, `feature/manager-review`, `feature/dashboard`, and so on.
- Merge into `main` only through a GitHub pull request.
- Commit small and often, with messages that say what changed.
- Never commit `.env` or any secret.

## Rules for Claude Code

- Before writing SQL for a schema, trigger or RLS change, explain the plan and wait for approval.
- Every database change goes in a new numbered file in `supabase/migrations/`. Never edit a migration that has already been run, so the database can be rebuilt from the repo.
- Don't use the `service_role` key, and don't propose workarounds that bypass RLS.
- Keep one Supabase client (`src/lib/supabase.js`). Don't create clients inside components.
- Put database queries in `src/lib/api.js`, not in components. Functions throw on error, and the page shows the message.
- Never send `status`, `manager_comment` or `user_id` from employee forms. The database sets and guards them.
- Writes that RLS can silently skip (update, delete) use `.select()` and treat 0 rows as an error.
- Routes: `/` My use cases, `/use-cases/new`, `/use-cases/:id/edit`, `/login`, `/signup`, and for managers only (`<ProtectedRoute managerOnly />`) `/review` and `/dashboard`.
- Dashboard cards: always use the `new-dashboard-card` skill (`.claude/skills/new-dashboard-card/SKILL.md`). Metrics are pure functions with tests, computed from one fetch, with no chart library and no pie charts. Total hours and hours by department count only `In use`; tools count all statuses. "By department" means `use_cases.department_id` (the department chosen on the use case), not the author's profile department.
- Manager review saves only `status` and `manager_comment` (`reviewUseCase` in `api.js`). Review filters live in the URL query (`?status=&department=`).
- Use plain functional React components and hooks. Don't add state libraries unless asked.
- Style with Tailwind utility classes only. Keep the UI simple and clean.
- Show loading and error states for every Supabase call.
- Update this file when the stack, structure or rules change.

## Deployment checklist

- `public/_redirects` exists with `/*  /index.html  200`
- Netlify env vars are set, and the site is connected to the GitHub repo (build settings in `netlify.toml`)
- Netlify Visitor access is set to no protection, or the grader gets a 401
- In Supabase Auth, Site URL = the Netlify URL, and email confirmation is OFF
- The login page shows the demo manager email and password
- At least 10 sample use cases across at least 3 departments: `node scripts/create-sample-users.mjs`, then run `supabase/seed.sql` in the SQL Editor
- The footer links to the GitHub repository
- The Supabase project is active (free projects pause after about a week of inactivity)
