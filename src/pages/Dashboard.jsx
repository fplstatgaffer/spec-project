import { useEffect, useState } from 'react'
import Spinner from '../components/Spinner.jsx'
import { ErrorMessage, secondaryButtonClass } from '../components/ui.jsx'
import { fetchAllUseCases, fetchDepartments } from '../lib/api.js'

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
          {/* Cards are added here with the new-dashboard-card skill. */}
        </div>
      )}
    </section>
  )
}
