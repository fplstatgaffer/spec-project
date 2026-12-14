// Shared building blocks for the Dashboard. Conventions are in
// .claude/skills/new-dashboard-card/SKILL.md (one hue for bars, text in slate,
// exactly one HeroStat per page, no pie charts or chart libraries).

export function DashboardCard({ title, subtitle, children, className = '' }) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
      <h2 className="font-semibold text-slate-900">{title}</h2>
      {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

// The one headline number of the page.
export function HeroStat({ value, unit, note }) {
  return (
    <div>
      <p className="text-5xl font-semibold tracking-tight text-slate-900 sm:text-6xl">
        {value}
        {unit && <span className="ml-2 text-2xl font-medium text-slate-500">{unit}</span>}
      </p>
      {note && <p className="mt-2 text-sm text-slate-500">{note}</p>}
    </div>
  )
}

// A small labelled number; `label` may be a node (e.g. a StatusBadge).
export function StatTile({ label, value, note }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
      <div className="text-sm text-slate-600">{label}</div>
      <div className="mt-1 text-3xl font-semibold text-slate-900">{value}</div>
      {note && <div className="mt-0.5 text-xs text-slate-500">{note}</div>}
    </div>
  )
}

// Ranked horizontal bars: name · bar · value. One hue; every value is printed,
// so the list is also the table view. items: [{ key, label, value }].
export function BarList({ items, format = (v) => v.toLocaleString('en-US'), emptyText = 'No data yet.' }) {
  if (!items.length) return <p className="text-sm text-slate-500">{emptyText}</p>
  const max = Math.max(...items.map((i) => i.value), 0)
  const total = items.reduce((sum, i) => sum + i.value, 0)

  return (
    <ul className="space-y-2.5">
      {items.map((item) => {
        const pct = max > 0 ? (item.value / max) * 100 : 0
        const share = total > 0 ? Math.round((item.value / total) * 100) : 0
        return (
          <li
            key={item.key}
            className="grid grid-cols-[minmax(5rem,9rem)_1fr] items-center gap-3 text-sm"
            title={`${item.label}: ${format(item.value)} (${share}% of total)`}
          >
            <span className="truncate text-slate-700">{item.label}</span>
            <span className="flex items-center gap-2">
              {item.value > 0 && (
                <span
                  className="h-3 rounded-r bg-indigo-500"
                  style={{ width: `max(${pct}%, 4px)`, maxWidth: 'calc(100% - 5.5rem)' }}
                  aria-hidden="true"
                />
              )}
              <span className="font-medium whitespace-nowrap text-slate-900 tabular-nums">{format(item.value)}</span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}
