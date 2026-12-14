import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { primaryButton, SectionHeading } from './components'
import { clearAdminProjects, isLocalProjectPreview } from './projectService'
import { supabase } from './supabase'

const Dashboard = lazy(() => import('./AdminDashboard'))

export function AdminRoute() {
  const [preview, setPreview] = useState(false)
  const [visible, setVisible] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [userId, setUserId] = useState<string | null | undefined>(supabase ? undefined : null)
  const [authorization, setAuthorization] = useState<{ userId: string; allowed: boolean } | null>(null)
  const [checkError, setCheckError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const timer = useRef<number | undefined>(undefined)
  const local = isLocalProjectPreview()
  const signedIn = Boolean(userId)
  const checking = Boolean(supabase) && (userId === undefined || (signedIn && authorization?.userId !== userId && !checkError))
  const isAdmin = Boolean(userId && authorization?.userId === userId && authorization.allowed)

  useLayoutEffect(() => {
    const oldTitle = document.title
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex, nofollow'
    document.head.append(robots)
    document.title = 'Project Admin | Portfolio'
    return () => {
      robots.remove()
      document.title = oldTitle
    }
  }, [])

  useEffect(() => {
    const client = supabase
    if (!client) return
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null)
    })
    return () => {
      subscription.unsubscribe()
      clearAdminProjects()
    }
  }, [])

  useEffect(() => {
    const client = supabase
    if (!client) return
    setCheckError(false)
    if (!userId) {
      setAuthorization(null)
      clearAdminProjects()
      return
    }

    let active = true
    void client.rpc('is_portfolio_admin').then(({ data, error: problem }) => {
      if (!active) return
      if (problem) {
        setCheckError(true)
        return
      }
      setAuthorization({ userId, allowed: data === true })
    })
    return () => { active = false }
  }, [userId, attempt])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  async function logout() {
    if (supabase) {
      const { error: problem } = await supabase.auth.signOut({ scope: 'local' })
      if (problem) throw new Error('Could not sign out. Try again.')
      clearAdminProjects()
      setAuthorization(null)
    }
    setVisible(false)
    setError('')
    setPreview(false)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if ((!supabase && !local) || loading) return
    const form = event.currentTarget
    setError('')
    setLoading(true)

    if (!supabase) {
      form.reset()
      timer.current = window.setTimeout(() => {
        setError('Password login is unavailable until Supabase is configured.')
        setLoading(false)
      }, 250)
      return
    }

    const fields = new FormData(form)
    const password = String(fields.get('password') ?? '')
    form.querySelector<HTMLInputElement>('[name=password]')!.value = ''
    setVisible(false)
    try {
      const { error: problem } = await supabase.auth.signInWithPassword({
        email: String(fields.get('email') ?? '').trim(),
        password,
      })
      if (problem) setError('Could not sign in. Check your email and password and try again.')
    } catch {
      setError('Could not reach Supabase. Try again.')
    } finally {
      setLoading(false)
    }
  }

  if (isAdmin || (local && preview)) {
    return <Suspense fallback={<main className="mx-auto max-w-lg p-8" role="status">Loading project management…</main>}>
      <Dashboard connected={isAdmin} onLogout={logout} />
    </Suspense>
  }

  return <main className="mx-auto grid min-h-dvh w-full max-w-lg content-center gap-5 px-5 py-12">
    <div className="rounded-card border border-border bg-cream p-6 shadow-card sm:p-8">
      <SectionHeading title="Project Admin" page />
      <p id="admin-access" className="mt-3 text-sm leading-relaxed text-muted">
        {supabase ? 'Sign in with your portfolio admin account.'
          : local ? 'Open the local preview to manage temporary projects.'
            : 'Admin access is locked until Supabase is configured.'}
      </p>
      {checking ? <p role="status" className="mt-5 text-sm text-muted">Checking access…</p>
        : signedIn ? <div className="mt-5 grid justify-items-start gap-3">
          <p role="alert" className="text-sm text-earth">{error || (checkError ? 'Could not verify admin access.' : 'This account does not have portfolio admin access.')}</p>
          {checkError && <button type="button" className="text-link min-h-11 text-sm font-semibold" onClick={() => { setError(''); setAttempt((current) => current + 1) }}>Retry check</button>}
          <button type="button" className={primaryButton} onClick={() => { void logout().catch(() => setError('Could not sign out. Try again.')) }}>Sign out</button>
        </div> : <form onSubmit={submit} aria-describedby="admin-access" aria-busy={loading} className="mt-6 grid gap-3">
          {supabase && <>
            <label htmlFor="admin-email" className="text-sm font-semibold">Email</label>
            <input id="admin-email" name="email" type="email" required autoComplete="username" className="min-h-12 rounded-control border border-border bg-paper px-3 py-2 focus:border-forest" />
          </>}
          <label htmlFor="admin-password" className="text-sm font-semibold">Password</label>
          <div className="flex min-h-12 items-stretch rounded-control border border-border bg-paper focus-within:border-forest">
            <input id="admin-password" name="password" type={visible ? 'text' : 'password'} required disabled={(!local && !supabase) || loading} autoComplete="current-password"
              className="min-w-0 flex-1 rounded-control bg-transparent px-3 py-2" />
            <button type="button" aria-label={visible ? 'Hide password' : 'Show password'} aria-controls="admin-password" disabled={(!local && !supabase) || loading}
              className="grid w-12 shrink-0 place-items-center rounded-control text-forest hover:bg-sage disabled:opacity-50" onClick={() => setVisible(!visible)}>
              {visible ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
          <div role="alert" className={error ? 'text-sm text-earth' : 'sr-only'}>{error}</div>
          <button type="submit" className={primaryButton + ' disabled:cursor-not-allowed disabled:opacity-55'} disabled={(!local && !supabase) || loading}>
            {loading ? 'Signing in…' : 'Login'}
          </button>
        </form>}
      {local && <button type="button" className="text-link mt-3 min-h-11 text-sm font-semibold" disabled={loading} onClick={() => setPreview(true)}>Open local preview</button>}
    </div>
    <Link to="/" className="text-link mx-auto inline-flex min-h-11 items-center text-sm font-semibold">Return to Portfolio</Link>
  </main>
}
