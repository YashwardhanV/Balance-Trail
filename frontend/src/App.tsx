import { useEffect, useState } from 'react'
import { api } from './api'
import { Dashboard } from './Dashboard'
import { LoginPage } from './components/LoginPage'
import { demoCredentials } from './demo'
import type { Credentials, CurrentUser } from './types'

interface AuthState {
  credentials: Credentials
  user: CurrentUser
}

export default function App() {
  const [auth, setAuth] = useState<AuthState | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Public demo: sign in automatically; fall back to the form if that fails.
  const [autoSignIn, setAutoSignIn] = useState(demoCredentials !== null)

  async function login(credentials: Credentials) {
    setBusy(true)
    setError(null)
    try {
      const user = await api.me(credentials)
      setAuth({ credentials, user })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not sign in')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (demoCredentials) {
      void login(demoCredentials).finally(() => setAutoSignIn(false))
    }
  }, [])

  if (!auth && autoSignIn) {
    return (
      <main className="grid min-h-screen place-items-center bg-ground px-4 text-center">
        <div>
          <p className="text-lg font-semibold text-slate-900">Opening the BalanceTrail demo...</p>
          <p className="mt-2 text-sm text-slate-600">The server sleeps when idle, so the first load can take about 15 seconds.</p>
        </div>
      </main>
    )
  }

  if (!auth) {
    return <LoginPage busy={busy} error={error} onLogin={login} />
  }

  return (
    <Dashboard
      credentials={auth.credentials}
      user={auth.user}
      onLogout={() => setAuth(null)}
    />
  )
}
