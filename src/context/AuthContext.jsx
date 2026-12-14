import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'

const AuthContext = createContext(null)

function fetchProfile(userId) {
  return supabase
    .from('profiles')
    .select('id, full_name, role, department_id, departments(name)')
    .eq('id', userId)
    .single()
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [sessionLoading, setSessionLoading] = useState(true)
  // The last profile fetch, tagged with the user it belongs to.
  const [profileResult, setProfileResult] = useState({ userId: null, profile: null, error: null })

  // Session: read once, then follow changes. Keep this callback synchronous:
  // awaiting other Supabase calls inside onAuthStateChange can deadlock.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setSessionLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      setSessionLoading(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user?.id ?? null

  // Load the profile whenever the logged-in user changes.
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    fetchProfile(userId).then(({ data, error }) => {
      if (!cancelled) setProfileResult({ userId, profile: data ?? null, error: error?.message ?? null })
    })
    return () => {
      cancelled = true
    }
  }, [userId])

  const refreshProfile = useCallback(async () => {
    if (!userId) return
    const { data, error } = await fetchProfile(userId)
    setProfileResult({ userId, profile: data ?? null, error: error?.message ?? null })
  }, [userId])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  // Ignore a result that belongs to a previous user.
  const current = userId && profileResult.userId === userId ? profileResult : null
  const profile = current?.profile ?? null

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    isManager: profile?.role === 'manager',
    loading: sessionLoading || (userId !== null && current === null),
    profileError: current?.error ?? null,
    refreshProfile,
    signOut,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
