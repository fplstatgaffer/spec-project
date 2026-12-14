import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import AuthShell from '../components/AuthShell.jsx'
import { ErrorMessage, buttonClass, inputClass } from '../components/ui.jsx'
import { DEMO_MANAGER } from '../constants.js'
import { supabase } from '../lib/supabase.js'

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setSubmitting(false)
    if (error) {
      setError(error.message)
      return
    }
    navigate(location.state?.from ?? '/', { replace: true })
  }

  function fillDemoManager() {
    setEmail(DEMO_MANAGER.email)
    setPassword(DEMO_MANAGER.password)
  }

  return (
    <AuthShell title="Log in" subtitle="Log your AI use cases and see the time they save.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block text-sm font-medium text-slate-700">
          Email
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Password
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </label>
        <ErrorMessage>{error}</ErrorMessage>
        <button type="submit" disabled={submitting} className={`w-full ${buttonClass}`}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600">
        No account yet?{' '}
        <Link to="/signup" className="font-medium text-indigo-600 hover:underline">
          Sign up
        </Link>
      </p>

      {DEMO_MANAGER.email && (
        <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
          <p className="font-semibold text-amber-900">Demo manager account</p>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-amber-900">
            <dt>Email</dt>
            <dd className="font-mono">{DEMO_MANAGER.email}</dd>
            <dt>Password</dt>
            <dd className="font-mono">{DEMO_MANAGER.password}</dd>
          </dl>
          <button
            type="button"
            onClick={fillDemoManager}
            className="mt-3 text-sm font-medium text-amber-800 underline hover:text-amber-950"
          >
            Fill in the demo manager
          </button>
        </div>
      )}
    </AuthShell>
  )
}
