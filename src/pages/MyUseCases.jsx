import { useAuth } from '../context/AuthContext.jsx'

// Placeholder: the list, create, edit and delete arrive in feature/use-case-form.
export default function MyUseCases() {
  const { profile, profileError } = useAuth()

  return (
    <section>
      <h1 className="text-2xl font-bold text-slate-900">My use cases</h1>
      {profileError ? (
        <p className="mt-2 text-sm text-red-700">Could not load your profile: {profileError}</p>
      ) : (
        <p className="mt-2 text-slate-600">
          Welcome{profile?.full_name ? `, ${profile.full_name}` : ''}
          {profile?.departments?.name ? ` (${profile.departments.name})` : ''}. Your use cases will
          appear here.
        </p>
      )}
    </section>
  )
}
