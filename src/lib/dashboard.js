// Dashboard metrics. Pure functions: use case rows in, plain numbers out.
// No React, no Supabase, so they run under `node --test`.
// Add new metrics with the new-dashboard-card skill (.claude/skills).

import { STATUSES } from '../constants.js'

// Postgres numeric can arrive as a string; invalid or missing values count as 0.
export function hoursOf(row) {
  const n = Number(row?.hours_saved_per_week)
  return Number.isFinite(n) ? n : 0
}

// Sort { label, value } items largest first, ties by label A→Z.
export function byValueDesc(a, b) {
  return b.value - a.value || a.label.localeCompare(b.label)
}

// Total hours saved per week: the sum of hours_saved_per_week over use cases
// with status 'In use' (every department, every author). `useCases` is how
// many In use rows the total comes from. No rows → { hours: 0, useCases: 0 }.
export function totalHoursInUse(rows) {
  let hours = 0
  let useCases = 0
  for (const row of rows ?? []) {
    if (row.status !== 'In use') continue
    hours += hoursOf(row)
    useCases += 1
  }
  return { hours, useCases }
}

// Use cases per status: how many use cases have each status (all departments,
// all authors). Every status in STATUSES appears, in workflow order, with 0
// when it has none. Rows with an unknown status are not counted.
export function countByStatus(rows) {
  const counts = Object.fromEntries(STATUSES.map((s) => [s, 0]))
  for (const row of rows ?? []) {
    if (Object.hasOwn(counts, row.status)) counts[row.status] += 1
  }
  return STATUSES.map((s) => ({ key: s, label: s, value: counts[s] }))
}
