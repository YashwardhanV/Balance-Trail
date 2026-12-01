import { useState, type FormEvent } from 'react'
import type { Credentials } from '../types'
import { BrandMark } from './BrandMark'
import { demoCredentials } from '../demo'

interface LoginPageProps {
  busy: boolean
  error: string | null
  onLogin: (credentials: Credentials) => Promise<void>
}

const features = [
  ['Chunked imports', 'Spring Batch reads large files in chunks and retries a chunk on a temporary database error.'],
  ['Idempotent reruns', 'Uploading the same file again reopens its earlier run instead of starting a new one.'],
  ['Two-way matching', 'Rows missing from the ledger and ledger rows missing from the file are both reported.'],
] as const

const inputClass =
  'mt-1.5 h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-slate-950 outline-none transition-colors focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15'

export function LoginPage({ busy, error, onLogin }: LoginPageProps) {
  const [username, setUsername] = useState(demoCredentials?.username ?? 'analyst')
  const [password, setPassword] = useState(demoCredentials?.password ?? 'change-me-now')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await onLogin({ username, password })
  }

  return (
    <main className="grid min-h-screen place-items-center bg-ground px-4 py-6 sm:px-8 sm:py-10">
      <section className="grid w-full max-w-5xl gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="hidden flex-col justify-between gap-12 rounded-xl bg-sidebar p-10 text-white lg:flex">
          <div>
            <BrandMark inverse />
            <h1 className="mt-16 max-w-md text-[40px] font-semibold leading-[1.1] tracking-[-0.03em]">
              Every transaction, accounted for in both directions.
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-7 text-slate-300">
              Import gateway files, compare them with the ledger, and review every record that does not line up.
            </p>
          </div>
          <dl className="grid gap-4 border-t border-white/10 pt-6">
            {features.map(([title, detail]) => (
              <div key={title} className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-400" aria-hidden="true" />
                <div>
                  <dt className="text-sm font-semibold">{title}</dt>
                  <dd className="mt-0.5 text-sm text-slate-400">{detail}</dd>
                </div>
              </div>
            ))}
          </dl>
        </div>

        <div className="flex flex-col justify-center rounded-xl border border-line bg-white px-6 py-10 sm:px-10">
          <div className="mb-10 lg:hidden">
            <BrandMark />
          </div>
          <h2 className="text-[28px] font-semibold tracking-[-0.02em] text-slate-950">Sign in</h2>
          <p className="mt-1.5 text-sm leading-6 text-slate-600">
            Use the analyst credentials configured for this environment.
          </p>

          <form className="mt-7 space-y-4" onSubmit={submit}>
            <label className="block text-sm font-medium text-slate-800">
              Username
              <input
                className={inputClass}
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                required
              />
            </label>
            <label className="block text-sm font-medium text-slate-800">
              Password
              <input
                className={inputClass}
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>
            {error ? (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
                {error}
              </p>
            ) : null}
            <button
              className="h-11 w-full rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={busy}
              type="submit"
            >
              {busy ? 'Signing in...' : 'Sign in to BalanceTrail'}
            </button>
          </form>
          <p className="mt-6 text-xs leading-5 text-slate-600">
            {demoCredentials
              ? `Public demo login: ${demoCredentials.username} / ${demoCredentials.password}`
              : 'Demo access is intended for local development. Change the default password before sharing a deployment.'}
          </p>
        </div>
      </section>
    </main>
  )
}
