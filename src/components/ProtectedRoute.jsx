import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../context/AuthContext.jsx'
import Spinner from './Spinner.jsx'

// Wraps pages that need a logged-in user. With managerOnly, employees are
// sent home. This is only for navigation: RLS is what protects the data.
export default function ProtectedRoute({ managerOnly = false }) {
  const { user, isManager, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Spinner />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (managerOnly && !isManager) return <Navigate to="/" replace />
  return <Outlet />
}

// For /login and /signup: a logged-in user goes straight to the app, back to
// the page they first asked for if there was one.
export function GuestOnlyRoute() {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <Spinner />
  if (user) return <Navigate to={location.state?.from ?? '/'} replace />
  return <Outlet />
}
