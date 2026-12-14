import { supabase } from './supabase.js'

// All database calls for use cases and departments live here, so pages stay
// simple and the queries stay consistent. RLS decides what each user may do;
// these functions never rely on the frontend for security.

const USE_CASE_COLUMNS =
  'id, user_id, title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment, created_at, updated_at, departments(name)'

export async function fetchDepartments() {
  const { data, error } = await supabase.from('departments').select('id, name').order('name')
  if (error) throw error
  return data
}

// The logged-in user's own use cases, newest first. The explicit user_id
// filter matters for managers: RLS lets them read everyone's rows.
export async function fetchMyUseCases(userId) {
  const { data, error } = await supabase
    .from('use_cases')
    .select(USE_CASE_COLUMNS)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function fetchUseCase(id) {
  const { data, error } = await supabase
    .from('use_cases')
    .select(USE_CASE_COLUMNS)
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return data // null when it doesn't exist or RLS hides it
}

// Only the fields an employee may set. status and manager_comment are left
// out: the database sets status to 'Idea' and rejects changes by employees.
function editableFields(values) {
  return {
    title: values.title.trim(),
    problem: values.problem.trim(),
    ai_tool: values.ai_tool,
    department_id: values.department_id,
    hours_saved_per_week: Number(values.hours_saved_per_week),
  }
}

export async function createUseCase(values) {
  const { data, error } = await supabase
    .from('use_cases')
    .insert(editableFields(values))
    .select(USE_CASE_COLUMNS)
    .single()
  if (error) throw error
  return data
}

export async function updateUseCase(id, values) {
  const { data, error } = await supabase
    .from('use_cases')
    .update(editableFields(values))
    .eq('id', id)
    .select(USE_CASE_COLUMNS)
  if (error) throw error
  if (!data.length) throw new Error('This use case could not be updated. It may have been deleted.')
  return data[0]
}

// ---------------------------------------------------------------------------
// Manager
// ---------------------------------------------------------------------------

// Every use case with its author's name, newest first. RLS returns all rows
// only to managers; an employee calling this would get just their own.
export async function fetchAllUseCases() {
  const { data, error } = await supabase
    .from('use_cases')
    .select(`${USE_CASE_COLUMNS}, author:profiles(full_name)`)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

// A manager's review: only status and manager_comment are sent. The guard
// trigger rejects anything else on other users' rows, and rejects this
// entirely for employees.
export async function reviewUseCase(id, { status, manager_comment }) {
  const comment = manager_comment?.trim() || null
  const { data, error } = await supabase
    .from('use_cases')
    .update({ status, manager_comment: comment })
    .eq('id', id)
    .select(`${USE_CASE_COLUMNS}, author:profiles(full_name)`)
  if (error) throw error
  if (!data.length) throw new Error('This use case could not be updated. It may have been deleted.')
  return data[0]
}

export async function deleteUseCase(id) {
  // .select() returns the deleted rows, so a delete that RLS silently
  // blocked (0 rows) is reported instead of looking like success.
  const { data, error } = await supabase.from('use_cases').delete().eq('id', id).select('id')
  if (error) throw error
  if (!data.length) throw new Error('This use case could not be deleted.')
}
