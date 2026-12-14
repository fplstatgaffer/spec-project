// Dashboard metrics. Pure functions: use case rows in, plain numbers out.
// No React, no Supabase, so they run under `node --test`.
// Add new metrics with the new-dashboard-card skill (.claude/skills).

import { AI_TOOLS, STATUSES } from '../constants.js'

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

export const UNKNOWN_DEPARTMENT_KEY = 'unknown'

// Hours saved per week by department: sum of hours_saved_per_week over use
// cases with status 'In use', grouped by the use case's own department_id.
// Every department in `departments` appears (0 when it has none), largest
// first, ties by name A→Z. Hours on a department not in the list go to an
// "Unknown department" row (only when > 0), so the rows always add up to
// totalHoursInUse().
export function hoursByDepartment(rows, departments) {
  const hours = new Map((departments ?? []).map((d) => [d.id, 0]))
  let unknown = 0
  for (const row of rows ?? []) {
    if (row.status !== 'In use') continue
    if (hours.has(row.department_id)) hours.set(row.department_id, hours.get(row.department_id) + hoursOf(row))
    else unknown += hoursOf(row)
  }
  const items = (departments ?? []).map((d) => ({ key: d.id, label: d.name, value: hours.get(d.id) }))
  items.sort(byValueDesc)
  if (unknown > 0) items.push({ key: UNKNOWN_DEPARTMENT_KEY, label: 'Unknown department', value: unknown })
  return items
}

// Most used AI tools: how many use cases name each tool, counting every
// status (Idea, Testing, In use, Rejected). Every tool in AI_TOOLS appears
// (0 when unused), most used first, ties by name A→Z. Unknown tool names are
// not counted, so the counts add up to the number of use cases.
export function countByTool(rows) {
  const counts = Object.fromEntries(AI_TOOLS.map((t) => [t, 0]))
  for (const row of rows ?? []) {
    if (Object.hasOwn(counts, row.ai_tool)) counts[row.ai_tool] += 1
  }
  return AI_TOOLS.map((t) => ({ key: t, label: t, value: counts[t] })).sort(byValueDesc)
}