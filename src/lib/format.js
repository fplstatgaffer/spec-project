// Up to one decimal, thousands separators: 1234.56 → "1,234.6", 3 → "3".
export function formatNumber(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '–'
  return n.toLocaleString('en-US', { maximumFractionDigits: 1 })
}

export function formatHours(value) {
  const text = formatNumber(value)
  return text === '–' ? text : `${text} h/week`
}

export function formatDate(value) {
  if (!value) return ''
  return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
