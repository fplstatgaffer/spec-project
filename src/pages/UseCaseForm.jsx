import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import Spinner from '../components/Spinner.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { ErrorMessage, buttonClass, inputClass, labelClass, secondaryButtonClass } from '../components/ui.jsx'
import { AI_TOOLS } from '../constants.js'
import { useAuth } from '../context/AuthContext.jsx'
import { createUseCase, fetchDepartments, fetchUseCase, updateUseCase } from '../lib/api.js'

const EMPTY = { title: '', problem: '', ai_tool: '', department_id: '', hours_saved_per_week: '' }

function validate(values) {
  const errors = {}
  if (!values.title.trim()) errors.title = 'Give the use case a title.'
  if (!values.problem.trim()) errors.problem = 'Describe the problem it solves.'
  if (!AI_TOOLS.includes(values.ai_tool)) errors.ai_tool = 'Choose the AI tool you use.'
  if (!values.department_id) errors.department_id = 'Choose a department.'
  const hours = values.hours_saved_per_week
  if (hours === '' || hours === null) errors.hours_saved_per_week = 'Enter the hours saved per week (0 or more).'
  else if (!Number.isFinite(Number(hours)) || Number(hours) < 0)
    errors.hours_saved_per_week = 'Hours must be a number, 0 or more.'
  return errors
}

// /use-cases/new creates; /use-cases/:id/edit edits one of your own.
export default function UseCaseForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { user, profile } = useAuth()
  const navigate = useNavigate()

  const [load, setLoad] = useState({ status: 'loading', departments: [], useCase: null, error: null })
  const [values, setValues] = useState(() => ({ ...EMPTY, department_id: profile?.department_id ?? '' }))
  const [errors, setErrors] = useState({})
  const [saveError, setSaveError] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    Promise.all([fetchDepartments(), isEdit ? fetchUseCase(id) : Promise.resolve(null)])
      .then(([departments, useCase]) => {
        if (cancelled) return
        setLoad({ status: 'ready', departments, useCase, error: null })
        if (useCase) {
          setValues({
            title: useCase.title,
            problem: useCase.problem,
            ai_tool: useCase.ai_tool,
            department_id: useCase.department_id,
            hours_saved_per_week: String(useCase.hours_saved_per_week),
          })
        }
      })
      .catch((err) => !cancelled && setLoad({ status: 'error', departments: [], useCase: null, error: err.message }))
    return () => {
      cancelled = true
    }
  }, [id, isEdit])

  function setField(name, value) {
    setValues((v) => ({ ...v, [name]: value }))
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaveError(null)
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length) return
    setSaving(true)
    try {
      if (isEdit) {
        await updateUseCase(id, values)
        navigate('/', { state: { flash: `Saved changes to "${values.title.trim()}".` } })
      } else {
        await createUseCase(values)
        navigate('/', { state: { flash: `Added "${values.title.trim()}". Its status is Idea until a manager reviews it.` } })
      }
    } catch (err) {
      setSaveError(err.message)
      setSaving(false)
    }
  }

  const heading = isEdit ? 'Edit use case' : 'New use case'

  if (load.status === 'loading') return <Spinner />

  if (load.status === 'error') {
    return (
      <Page heading={heading}>
        <ErrorMessage>Could not load the form: {load.error}</ErrorMessage>
      </Page>
    )
  }

  if (isEdit && !load.useCase) {
    return (
      <Page heading={heading}>
        <ErrorMessage>This use case doesn't exist or you don't have access to it.</ErrorMessage>
      </Page>
    )
  }

  if (isEdit && load.useCase.user_id !== user.id) {
    return (
      <Page heading={heading}>
        <ErrorMessage>You can only edit your own use cases.</ErrorMessage>
      </Page>
    )
  }

  const fieldError = (name) =>
    errors[name] && (
      <span className="mt-1 block text-xs font-normal text-red-600" role="alert">
        {errors[name]}
      </span>
    )
  const invalid = (name) => (errors[name] ? ' border-red-400' : '')

  return (
    <Page heading={heading}>
      {isEdit && (
        <div className="mb-6 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
          <div className="flex items-center gap-2">
            <span className="font-medium text-slate-700">Status:</span>
            <StatusBadge status={load.useCase.status} />
            <span className="text-slate-500">(set by a manager)</span>
          </div>
          {load.useCase.manager_comment && (
            <p className="mt-2 whitespace-pre-line text-slate-700">
              <span className="font-medium">Manager comment:</span> {load.useCase.manager_comment}
            </p>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <label className={labelClass}>
          Title <span className="text-red-600">*</span>
          <input
            type="text"
            maxLength={150}
            value={values.title}
            onChange={(e) => setField('title', e.target.value)}
            placeholder="e.g. Drafting weekly sales reports"
            className={inputClass + invalid('title')}
          />
          {fieldError('title')}
        </label>

        <label className={labelClass}>
          Problem it solves <span className="text-red-600">*</span>
          <textarea
            rows={5}
            value={values.problem}
            onChange={(e) => setField('problem', e.target.value)}
            placeholder="What did you do before, and how does AI help?"
            className={inputClass + invalid('problem')}
          />
          {fieldError('problem')}
        </label>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className={labelClass}>
            AI tool used <span className="text-red-600">*</span>
            <select
              value={values.ai_tool}
              onChange={(e) => setField('ai_tool', e.target.value)}
              className={inputClass + invalid('ai_tool')}
            >
              <option value="" disabled>
                Choose a tool
              </option>
              {AI_TOOLS.map((tool) => (
                <option key={tool} value={tool}>
                  {tool}
                </option>
              ))}
            </select>
            {fieldError('ai_tool')}
          </label>

          <label className={labelClass}>
            Department <span className="text-red-600">*</span>
            <select
              value={values.department_id}
              onChange={(e) => setField('department_id', e.target.value)}
              className={inputClass + invalid('department_id')}
            >
              <option value="" disabled>
                Choose a department
              </option>
              {load.departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            {fieldError('department_id')}
          </label>
        </div>

        <label className={`${labelClass} sm:w-1/2`}>
          Hours saved per week <span className="text-red-600">*</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.5"
            value={values.hours_saved_per_week}
            onChange={(e) => setField('hours_saved_per_week', e.target.value)}
            placeholder="e.g. 2.5"
            className={inputClass + invalid('hours_saved_per_week')}
          />
          {fieldError('hours_saved_per_week')}
        </label>

        {!isEdit && (
          <p className="text-sm text-slate-500">New use cases start with status Idea. A manager reviews them.</p>
        )}

        <ErrorMessage>{saveError}</ErrorMessage>

        <div className="flex gap-3">
          <button type="submit" disabled={saving} className={buttonClass}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add use case'}
          </button>
          <Link to="/" className={secondaryButtonClass}>
            Cancel
          </Link>
        </div>
      </form>
    </Page>
  )
}

function Page({ heading, children }) {
  return (
    <section className="mx-auto max-w-2xl">
      <Link to="/" className="text-sm font-medium text-indigo-600 hover:text-indigo-800">
        ← My use cases
      </Link>
      <h1 className="mt-2 mb-6 text-2xl font-bold text-slate-900">{heading}</h1>
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">{children}</div>
    </section>
  )
}
