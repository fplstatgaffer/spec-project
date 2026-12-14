// Dashboard metrics. Pure functions: use case rows in, plain numbers out.
// No React, no Supabase, so they run under `node --test`.
// Add new metrics with the new-dashboard-card skill (.claude/skills).

// Postgres numeric can arrive as a string; invalid or missing values count as 0.
export function hoursOf(row) {
  const n = Number(row?.hours_saved_per_week)
  return Number.isFinite(n) ? n : 0
}

// Sort { label, value } items largest first, ties by label A→Z.
export function byValueDesc(a, b) {
  return b.value - a.value || a.label.localeCompare(b.label)
}
