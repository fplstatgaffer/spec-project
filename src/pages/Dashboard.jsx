import { useEffect, useMemo, useState } from 'react'
import { BarList, DashboardCard, HeroStat, StatTile } from '../components/dashboard.jsx'
import Spinner from '../components/Spinner.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { ErrorMessage, secondaryButtonClass } from '../components/ui.jsx'
import { fetchAllUseCases, fetchDepartments } from '../lib/api.js'
import { countByStatus, hoursByDepartment, totalHoursInUse, countByTool } from '../lib/dashboard.js'
import { formatHours, formatNumber } from '../lib/format.js'

// Manager only. Loads all use cases and departments once; every card is a
// pure metric from src/lib/dashboard.js (see the new-dashboard-card skill).
export default function Dashboard() {
  const [load, setLoad] = useState({ status: 'loading', items: [], departments: [], error: null })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    Promise.all([fetchAllUseCases(), fetchDepartments()])
      .then(([items, departments]) => !cancelled && setLoad({ status: 'ready', items, departments, error: null }))
      .catch((err) => !cancelled && setLoad({ status: 'error', items: [], departments: [], error: err.message }))
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const { items, departments } = load
  const total = useMemo(() => totalHoursInUse(items), [items])
  const perStatus = useMemo(() => countByStatus(items), [items])
  const statusTotal = perStatus.reduce((sum, s) => sum + s.value, 0)
  const perDepartment = useMemo(() => hoursByDepartment(items, departments), [items, departments])
  const perTool = useMemo(() => countByTool(items), [items])

  function refresh() {
    setLoad((prev) => ({ ...prev, status: 'loading' }))
    setReloadKey((k) => k + 1)
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">How much time AI saves the company, by tool and department.</p>
        </div>
        <button type="button" onClick={refresh} disabled={load.status === 'loading'} className={secondaryButtonClass}>
          Refresh
        </button>
      </div>

      {load.status === 'loading' && <Spinner label="Loading dashboard…" />}

      {load.status === 'error' && <ErrorMessage>Could not load the dashboard: {load.error}</ErrorMessage>}

      {load.status === 'ready' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <DashboardCard
            title="Total hours saved per week"
            subtitle="Sum of hours saved per week, counting only use cases with status In use."
            className="lg:col-span-2"
          >
            <HeroStat
              value={formatNumber(total.hours)}
              unit="h/week"
              note={
                total.useCases === 0
                  ? 'No use cases are In use yet.'
                  : `From ${total.useCases.toLocaleString('en-US')} use case${total.useCases === 1 ? '' : 's'} in use.`
              }
            />
          </DashboardCard>
          <DashboardCard
            title="Use cases per status"
            subtitle={`Number of use cases in each status, all departments. ${statusTotal.toLocaleString('en-US')} in total.`}
            className="lg:col-span-2"
          >
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {perStatus.map((s) => (
                <StatTile
                  key={s.key}
                  label={<StatusBadge status={s.label} />}
                  value={s.value.toLocaleString('en-US')}
                  note={statusTotal > 0 ? `${Math.round((s.value / statusTotal) * 100)}% of all` : undefined}
                />
              ))}
            </div>
          </DashboardCard>
          <DashboardCard
            title="Hours saved per week by department"
            subtitle="Only use cases with status In use, by the department on the use case. Adds up to the total."
          >
            <BarList items={perDepartment} format={formatHours} emptyText="No departments found." />
          </DashboardCard>
          <DashboardCard
            title="Most used AI tools"
            subtitle="Number of use cases per tool, counting every status. Most used first."
          >
            <BarList
              items={perTool}
              format={(n) => `${n.toLocaleString('en-US')} use case${n === 1 ? '' : 's'}`}
            />
          </DashboardCard>
          {/* Cards are added here with the new-dashboard-card skill. */}
        </div>
      )}
    </section>
  )
}
