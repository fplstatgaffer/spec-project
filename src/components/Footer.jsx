import { GITHUB_URL } from '../constants.js'

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 py-6 text-center text-sm text-slate-500">
      AI Use-Case Tracker ·{' '}
      <a
        href={GITHUB_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-indigo-600 hover:underline"
      >
        Source code on GitHub
      </a>
    </footer>
  )
}
