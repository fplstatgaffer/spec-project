// Must match the CHECK constraints in supabase/migrations/0001_schema.sql.
export const AI_TOOLS = ['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other']
export const STATUSES = ['Idea', 'Testing', 'In use', 'Rejected']

export const GITHUB_URL = 'https://github.com/fplstatgaffer/spec-project'

// Shown on the login page so the grader can test the manager role.
// This account's role is set to 'manager' by hand in Supabase. The password
// is public on purpose: it is a demo account, so never reuse it elsewhere.
export const DEMO_MANAGER = {
  email: 'manager@test.local',
  password: 'manager.123',
}
