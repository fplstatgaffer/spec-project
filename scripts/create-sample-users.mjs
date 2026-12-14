// Creates the sample employee accounts that supabase/seed.sql assigns use cases to.
// Uses the normal public sign-up with the anon key (same as the app), so every
// profile is created by the database trigger with role 'employee'.
//
// Run:  node scripts/create-sample-users.mjs
// Safe to run again: existing accounts are skipped.
// Needs email confirmation OFF in Supabase (Authentication > Sign In / Providers > Email).

import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

// Demo accounts only. This password is not secret; never reuse it elsewhere.
const PASSWORD = 'Sample.2026!'

export const SAMPLE_USERS = [
  { email: 'ana.petrovska@sample.local', full_name: 'Ana Petrovska', department: 'Sales' },
  { email: 'marko.ilievski@sample.local', full_name: 'Marko Ilievski', department: 'Marketing' },
  { email: 'elena.stojanova@sample.local', full_name: 'Elena Stojanova', department: 'Finance' },
  { email: 'ivan.trajkovski@sample.local', full_name: 'Ivan Trajkovski', department: 'HR' },
  { email: 'sara.nikolova@sample.local', full_name: 'Sara Nikolova', department: 'IT' },
]

function readEnv(path = '.env') {
  const env = {}
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const i = line.indexOf('=')
    if (i > 0 && !line.trimStart().startsWith('#')) env[line.slice(0, i).trim()] = line.slice(i + 1).trim()
  }
  return env
}

const env = readEnv()
const url = env.VITE_SUPABASE_URL
const anonKey = env.VITE_SUPABASE_ANON_KEY
if (!url || !anonKey) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env')
  process.exit(1)
}

const client = () => createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } })

const { data: departments, error: deptError } = await client().from('departments').select('id, name')
if (deptError) {
  console.error('Could not read departments:', deptError.message)
  process.exit(1)
}
const deptId = Object.fromEntries(departments.map((d) => [d.name, d.id]))

let failed = 0
for (const user of SAMPLE_USERS) {
  const sb = client()
  const { data, error } = await sb.auth.signUp({
    email: user.email,
    password: PASSWORD,
    options: { data: { full_name: user.full_name, department_id: deptId[user.department] ?? '' } },
  })
  if (error && /already registered/i.test(error.message)) {
    console.log(`exists   ${user.email}`)
  } else if (error) {
    failed += 1
    console.log(`FAILED   ${user.email}: ${error.message}`)
  } else if (!data.session) {
    failed += 1
    console.log(`PENDING  ${user.email}: created but needs email confirmation. Turn confirmation off.`)
  } else {
    console.log(`created  ${user.email} (${user.full_name}, ${user.department})`)
  }
  await sb.auth.signOut()
}

if (failed) process.exit(1)
console.log('\nDone. Now run supabase/seed.sql in the Supabase SQL Editor.')
