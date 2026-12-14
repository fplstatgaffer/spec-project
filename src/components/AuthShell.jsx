import Footer from './Footer.jsx'

// Centered card layout for the login and sign-up pages.
export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center">
            <p className="text-sm font-semibold tracking-wide text-indigo-600 uppercase">
              AI Use-Case Tracker
            </p>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">{children}</div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
