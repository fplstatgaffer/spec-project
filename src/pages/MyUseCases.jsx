import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import Spinner from '../components/Spinner.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { ErrorMessage, SuccessMessage, buttonClass, dangerLinkClass, secondaryButtonClass } from '../components/ui.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { deleteUseCase, fetchMyUseCases } from '../lib/api.js'
import { formatDate, formatHours } from '../lib/format.js'

export default function MyUseCases() {
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [load, setLoad] = useState({ status: 'loading', items: [], error: null })
  const [reloadKey, setReloadKey] = useState(0)
  // A one-time message passed by the form after saving ("Use case created").
  const [flash, setFlash] = useState(() => location.state?.flash ?? null)
  const [actionError, setActionError] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  // Clear the message from history so a refresh doesn't show it again.
  useEffect(() => {
    if (location.state?.flash) navigate('.', { replace: true, state: null })
  }, [location.state, navigate])

  useEffect(() => {
    let cancelled = false
    fetchMyUseCases(user.id)
      .then((items) => !cancelled && setLoad({ status: 'ready', items, error: null }))
      .catch((err) => !cancelled && setLoad({ status: 'error', items: [], error: err.message }))
    return () => {
      cancelled = true
    }
  }, [user.id, reloadKey])

  function retry() {
    setLoad({ status: 'loading', items: [], error: null })
    setReloadKey((k) => k + 1)
  }

  async function handleDelete(useCase) {
    if (!window.confirm(`Delete "${useCase.title}"? This cannot be undone.`)) return
    setActionError(null)
    setFlash(null)
    setDeletingId(useCase.id)
    try {
      await deleteUseCase(useCase.id)
      setLoad((prev) => ({ ...prev, items: prev.items.filter((u) => u.id !== useCase.id) }))
      setFlash(`Deleted "${useCase.title}".`)
    } catch (err) {
      setActionError(err.message)
    } finally {
      setDeletingId(null)
    }
  }

  const items = load.items
  const totalHours = items.reduce((sum, u) => sum + Number(u.hours_saved_per_week || 0), 0)

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My use cases</h1>
          {load.status === 'ready' && items.length > 0 && (
            <p className="mt-1 text-sm text-slate-500">
              {items.length} use case{items.length === 1 ? '' : 's'} · {formatHours(totalHours)} in total
            </p>
          )}
        </div>
        <Link to="/use-cases/new" className={buttonClass}>
          + New use case
        </Link>
      </div>

      <SuccessMessage>{flash}</SuccessMessage>
      <ErrorMessage>{actionError}</ErrorMessage>

      {load.status === 'loading' && <Spinner label="Loading your use cases…" />}

      {load.status === 'error' && (
        <div className="space-y-3">
          <ErrorMessage>Could not load your use cases: {load.error}</ErrorMessage>
          <button type="button" onClick={retry} className={secondaryButtonClass}>
            Try again
          </button>
        </div>
      )}

      {load.status === 'ready' && items.length === 0 && (
        <div className="rounded-xl border-2 border-dashed border-slate-200 bg-white px-6 py-12 text-center">
          <h2 className="font-semibold text-slate-900">No use cases yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Log the first way you use AI at work and how much time it saves you.
          </p>
          <Link to="/use-cases/new" className={`mt-4 inline-block ${buttonClass}`}>
            Add your first use case
          </Link>
        </div>
      )}

      {load.status === 'ready' && items.length > 0 && (
        <ul className="space-y-3">
          {items.map((u) => (
            <li key={u.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold break-words text-slate-900">{u.title}</h2>
                  <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-500">
                    <span className="font-medium text-slate-700">{u.ai_tool}</span>
                    <span>{formatHours(u.hours_saved_per_week)}</span>
                    {u.departments?.name && <span>{u.departments.name}</span>}
                    <span>Added {formatDate(u.created_at)}</span>
                  </p>
                </div>
                <StatusBadge status={u.status} />
              </div>

              <p className="mt-3 line-clamp-3 text-sm whitespace-pre-line text-slate-700">{u.problem}</p>

              {u.manager_comment && (
                <div className="mt-3 rounded-md border-l-4 border-indigo-300 bg-indigo-50 px-3 py-2 text-sm">
                  <span className="font-medium text-indigo-900">Manager comment: </span>
                  <span className="whitespace-pre-line text-indigo-900">{u.manager_comment}</span>
                </div>
              )}

              <div className="mt-4 flex gap-4 border-t border-slate-100 pt-3">
                <Link
                  to={`/use-cases/${u.id}/edit`}
                  className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
                >
                  Edit
                </Link>
                <button
                  type="button"
                  onClick={() => handleDelete(u)}
                  disabled={deletingId === u.id}
                  className={dangerLinkClass}
                >
                  {deletingId === u.id ? 'Deleting…' : 'Delete'}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
