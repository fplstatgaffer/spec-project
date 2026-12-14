import { createClient } from '@supabase/supabase-js'

// The one Supabase client for the whole app. Uses the anon (publishable) key
// only: every permission is enforced by RLS in the database.
const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  throw new Error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env (locally) or set them in Netlify.',
  )
}

export const supabase = createClient(url, anonKey)
