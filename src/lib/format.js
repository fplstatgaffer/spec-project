export function formatHours(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '–'
  return `${n.toLocaleString('en-US', { maximumFractionDigits: 1 })} h/week`
}

export function formatDate(value) {
  if (!value) return ''
  return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
