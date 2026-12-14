// Shared Tailwind classes and tiny UI pieces used across pages.

export const inputClass =
  'mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none'

export const labelClass = 'block text-sm font-medium text-slate-700'

export const buttonClass =
  'rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50'

export const secondaryButtonClass =
  'rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50'

export const dangerLinkClass =
  'text-sm font-medium text-red-600 hover:text-red-800 disabled:cursor-not-allowed disabled:opacity-50'

export function ErrorMessage({ children }) {
  if (!children) return null
  return (
    <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
      {children}
    </p>
  )
}

export function SuccessMessage({ children }) {
  if (!children) return null
  return (
    <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-800" role="status">
      {children}
    </p>
  )
}
