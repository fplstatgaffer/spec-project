import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import Spinner from '../components/Spinner.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import {
  ErrorMessage,
  SuccessMessage,
  buttonClass,
  inputClass,
  labelClass,
  secondaryButtonClass,
} from '../components/ui.jsx'
import { STATUSES } from '../constants.js'
import { fetchAllUseCases, fetchDepartments, reviewUseCase } from '../lib/api.js'
import { formatDate, formatHours } from '../lib/format.js'

const COMMENT_MAX = 500

// Manager only (guarded in App.jsx and, for the data, by RLS).
// Filters live in the URL (?status=Testing&department=<id>) so a refresh keeps them.
export default function Review() {
  const [searchParams, setSearchParams] = useSearchParams()
  const statusFilter = searchParams.get('status') ?? ''
  const departmentFilter = searchParams.get('department') ?? ''

  const [load, setLoad] = useState({ status: 'loading', items: [], departments: [], error: null })
  const [reloadKey, setReloadKey] = useState(0)
  const [message, setMessage] = useState(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([fetchAllUseCases(), fetchDepartments()])
      .then(([items, departments]) => !cancelled && setLoad({ status: 'ready', items, departments, error: null }))
      .catch((err) => !cancelled && setLoad({ status: 'error', items: [], departments: [], error: err.message }))
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  function retry() {
    setLoad({ status: 'loading', items: [], departments: [], error: null })
    setReloadKey((k) => k + 1)
  }

  function setFilter(name, value) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(name, value)
    else next.delete(name)
    setSearchParams(next, { replace: true })
  }

  function handleSaved(updated) {
    setLoad((prev) => ({ ...prev, items: prev.items.map((u) => (u.id === updated.id ? updated : u)) }))
    const hidden = statusFilter && updated.status !== statusFilter
    setMessage(
      `Saved "${updated.title}": ${updated.status}.` +
        (hidden ? ' It no longer matches the status filter, so it is hidden now.' : ''),
    )
  }

  const visible = load.items.filter(
    (u) =>
      (!statusFilter || u.status === statusFilter) && (!departmentFilter || u.department_id === departmentFilter),
  )
  const filtersOn = Boolean(statusFilter || departmentFilter)

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Review use cases</h1>
        <p className="mt-1 text-sm text-slate-500">All use cases from all employees. Set a status and leave a comment.</p>
      </div>

      <div className="flex flex-wrap items-end gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <label className={`${labelClass} w-full sm:w-48`}>
          Status
          <select value={statusFilter} onChange={(e) => setFilter('status', e.target.value)} className={inputClass}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className={`${labelClass} w-full sm:w-48`}>
          Department
          <select
            value={departmentFilter}
            onChange={(e) => setFilter('department', e.target.value)}
            className={inputClass}
          >
            <option value="">All departments</option>
            {load.departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        {filtersOn && (
          <button type="button" onClick={() => setSearchParams({}, { replace: true })} className={secondaryButtonClass}>
            Clear filters
          </button>
        )}
        {load.status === 'ready' && (
          <p className="ml-auto self-center text-sm text-slate-500">
            Showing {visible.length} of {load.items.length}
          </p>
        )}
      </div>

      <SuccessMessage>{message}</SuccessMessage>

      {load.status === 'loading' && <Spinner label="Loading use cases…" />}

      {load.status === 'error' && (
        <div className="space-y-3">
          <ErrorMessage>Could not load use cases: {load.error}</ErrorMessage>
          <button type="button" onClick={retry} className={secondaryButtonClass}>
            Try again
          </button>
        </div>
      )}

      {load.status === 'ready' && visible.length === 0 && (
        <div className="rounded-xl border-2 border-dashed border-slate-200 bg-white px-6 py-12 text-center text-slate-500">
          {load.items.length === 0 ? 'No use cases have been logged yet.' : 'No use cases match these filters.'}
        </div>
      )}

      {load.status === 'ready' && visible.length > 0 && (
        <ul className="space-y-4">
          {visible.map((u) => (
            <ReviewCard key={u.id} useCase={u} onSaved={handleSaved} onStart={() => setMessage(null)} />
          ))}
        </ul>
      )}
    </section>
  )
}

function ReviewCard({ useCase, onSaved, onStart }) {
  const [status, setStatus] = useState(useCase.status)
  const [comment, setComment] = useState(useCase.manager_comment ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [expanded, setExpanded] = useState(false)

  const dirty = status !== useCase.status || comment.trim() !== (useCase.manager_comment ?? '')

  async function handleSave(e) {
    e.preventDefault()
    onStart()
    setError(null)
    setSaving(true)
    try {
      const updated = await reviewUseCase(useCase.id, { status, manager_comment: comment })
      setComment(updated.manager_comment ?? '')
      onSaved(updated)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  function handleReset() {
    setStatus(useCase.status)
    setComment(useCase.manager_comment ?? '')
    setError(null)
  }

  const long = useCase.problem.length > 220 || useCase.problem.split('\n').length > 3

  return (
    <li className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold break-words text-slate-900">{useCase.title}</h2>
            <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-500">
              <span className="font-medium text-slate-700">{useCase.author?.full_name || 'Unknown author'}</span>
              {useCase.departments?.name && <span>{useCase.departments.name}</span>}
              <span>{useCase.ai_tool}</span>
              <span>{formatHours(useCase.hours_saved_per_week)}</span>
              <span>{formatDate(useCase.created_at)}</span>
            </p>
          </div>
          <StatusBadge status={useCase.status} />
        </div>
        <p className={`mt-3 text-sm whitespace-pre-line text-slate-700 ${expanded ? '' : 'line-clamp-3'}`}>
          {useCase.problem}
        </p>
        {long && (
          <button
            type="button"
            onClick={() => setExpanded((x) => !x)}
            className="mt-1 text-sm font-medium text-indigo-600 hover:text-indigo-800"
          >
            {expanded ? 'Show less' : 'Show more'}
          </button>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-3 rounded-b-xl border-t border-slate-100 bg-slate-50 p-5">
        <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
          <label className={labelClass}>
            Status
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Manager comment
            <textarea
              rows={2}
              maxLength={COMMENT_MAX}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Optional: feedback the employee will see"
              className={inputClass}
            />
            <span className="mt-1 block text-right text-xs font-normal text-slate-400">
              {comment.length}/{COMMENT_MAX}
            </span>
          </label>
        </div>
        <ErrorMessage>{error}</ErrorMessage>
        <div className="flex items-center gap-3">
          <button type="submit" disabled={!dirty || saving} className={buttonClass}>
            {saving ? 'Saving…' : 'Save review'}
          </button>
          {dirty && !saving && (
            <button type="button" onClick={handleReset} className={secondaryButtonClass}>
              Undo changes
            </button>
          )}
          {!dirty && !saving && useCase.updated_at !== useCase.created_at && (
            <span className="text-xs text-slate-400">Last changed {formatDate(useCase.updated_at)}</span>
          )}
        </div>
      </form>
    </li>
  )
}
