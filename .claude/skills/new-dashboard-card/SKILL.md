---
name: new-dashboard-card
description: Add or change a number on the manager Dashboard (a KPI, a count, a breakdown or a ranked list) following this project's conventions. A pure metric function in src/lib/dashboard.js, a node test proving the number matches the data, and a card on src/pages/Dashboard.jsx. Use when asked to add, change or fix a dashboard card, metric, KPI, total or breakdown.
---

# New dashboard card

Adds one number or breakdown to the manager Dashboard (`/dashboard`). Each card
is three parts, always in this order:

1. a **metric function** in `src/lib/dashboard.js` (pure: data in, numbers out),
2. **tests** in `src/lib/dashboard.test.js` (run with `npm test`),
3. a **card** on `src/pages/Dashboard.jsx`, built from `src/components/dashboard.jsx`.

The grader checks that "the dashboard shows numbers that match the data". The
tests and the SQL check in step 6 prove that.

The argument names the card, for example `/new-dashboard-card hours saved by department`.

## Step 1: Pin down the definition before writing code

Write a one-sentence definition. It becomes the card's subtitle. Settle:

- **Which use cases count?** Which statuses (for example only `In use`)? All departments?
- **What is measured?** A count of use cases, or a sum of `hours_saved_per_week`?
- **Which categories always show?** Show every status (`STATUSES`), every department
  (from the `departments` table) and every tool (`AI_TOOLS`), with 0 where there is no
  data. A missing row reads as a bug.
- **Sort order:** ranked lists are largest first. Break ties by name (A→Z), so the
  order is stable. Statuses keep their workflow order (Idea, Testing, In use, Rejected).
- **Empty data:** what the card shows when there are no use cases (0, not NaN or blank).

These decisions are already made for this project:
- Total hours saved per week counts **only status `In use`**.
- Hours by department counts **only `In use`**, so the departments add up to the total.
- Most used AI tools counts **use cases of every status**, per tool.

If the request is unclear on any of these, ask before writing code.

## Step 2: Add the metric function to `src/lib/dashboard.js`

- Input: the rows the Dashboard already loads (`fetchAllUseCases()`), plus
  `departments` (`fetchDepartments()`) when the metric is per department. **Never
  add a new Supabase query for a card.** The page loads the data once.
- Output: plain numbers or arrays of `{ key, label, value }`. No JSX, no formatting
  strings, no Supabase imports, so it runs under `node --test`.
- Convert hours with `Number(row.hours_saved_per_week)`, because Postgres `numeric` can
  arrive as a string. Treat a missing or invalid value as 0.
- Round only for display (`formatHours`), never inside the metric.
- Import category lists from `src/constants.js` (`STATUSES`, `AI_TOOLS`). Never retype them.
- Export it with a short comment that repeats the definition from step 1.

## Step 3: Test it in `src/lib/dashboard.test.js`

Use `node:test` and `node:assert/strict`, and use the `uc()` helper at the top of the file to build rows. Cover at least:

- the normal case, with hand-checked expected numbers,
- **filters**: rows that must *not* count (another status, for example) are excluded,
- decimals and 0 hours, and hours given as a string (`'2.5'`),
- **empty input** returns zeros for every category, not an empty list,
- sort order, including a tie.

Run `npm test`. Every test must pass before moving on.

## Step 4: Render the card with the shared dashboard components

From `src/components/dashboard.jsx`:

| Component | Use for |
|---|---|
| `<HeroStat>` | The one headline number. **Exactly one per page**: total hours saved per week. |
| `<StatTile>` | A handful of headline numbers in a row (counts per status). |
| `<BarList>` | A breakdown to compare or rank (departments, tools). |
| `<DashboardCard>` | The frame: `title` + `subtitle` (the definition from step 1). |

Visual rules. They follow the dataviz guidance, so don't improvise:

- **Form:** one number goes in a stat or hero figure, never a one-bar chart. Compare or rank with
  horizontal bars, largest first. **No pie or donut charts, no dual axes, no chart library.**
- **Colour:** bars use one hue (`bg-indigo-500`). They show size, not identity, so
  never give each bar its own colour. Status colours appear only through `<StatusBadge>`,
  always with the status name beside them, never as colour alone.
- **Text never wears the bar colour.** Labels and values use the slate text colours.
- **Bars:** at most 24px thick (use `h-3`), rounded at the data end and square at the
  baseline. A zero value draws no bar but keeps its row and shows `0`. The value is
  printed at the bar's tip as one number. The share and anything else go in the `title` tooltip.
- **Numbers:** hours via `formatHours()`, counts via `toLocaleString()`. Big standalone
  numbers use proportional digits; aligned columns use `tabular-nums`.
- **Labels:** card titles in sentence case, no trailing colon. The subtitle states which
  use cases count.
- Every value is visible as text, so the list doubles as the table view.

Compute in the page with `useMemo(() => metric(items, departments), [items, departments])`.

## Step 5: Verify

```bash
npm test        # metric tests
npm run lint
npm run build
```

Then look at `/dashboard` as the demo manager (`npm run dev`) and check the layout: no
overflowing labels, sensible order, and the zero rows present.

## Step 6: Prove the numbers match the database

Give the user a SQL query for the Supabase SQL Editor that computes the same metric
directly, so they can compare it with the card. For example, total hours:

```sql
select coalesce(sum(hours_saved_per_week), 0) as total_in_use
from public.use_cases
where status = 'In use';
```

## Step 7: Finish

- If this card added a new rule or definition, update CLAUDE.md.
- Commit on the `feature/dashboard` branch (or a new `feature/dashboard-*` branch):
  `Add dashboard card: <name>`.

## Don't

- Don't query Supabase from a card or a metric function.
- Don't use the service_role key or any query that bypasses RLS. Managers already read all
  rows through RLS. The Dashboard route is `managerOnly`.
- Don't add a SQL view or function for a metric unless the data no longer fits in
  one fetch. If you do, it needs `security_invoker = true`, GRANTs and a migration.
- Don't hard-code department names. They come from the database.
- Don't start a metric function's name with `use` (for example `useCasesByTool`). React
  treats it as a hook, and the linter fails when it's called inside `useMemo`. Use
  `countBy…`, `hoursBy…` or `total…`.
