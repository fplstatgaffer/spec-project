const STYLES = {
  Idea: 'bg-slate-100 text-slate-700 ring-slate-200',
  Testing: 'bg-amber-50 text-amber-800 ring-amber-200',
  'In use': 'bg-green-50 text-green-800 ring-green-200',
  Rejected: 'bg-red-50 text-red-700 ring-red-200',
}

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
        STYLES[status] ?? STYLES.Idea
      }`}
    >
      {status}
    </span>
  )
}
