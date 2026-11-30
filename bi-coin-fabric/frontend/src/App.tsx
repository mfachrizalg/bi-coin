import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import Workspace from './pages/Workspace'
import { getErrorMessage, getMe, hasAccessToken, login, onUnauthorized, setAccessToken } from './lib/api'
import LoadingSkeleton from './components/LoadingSkeleton'

export type Tab = 'identity' | 'wallet' | 'transfer' | 'approval' | 'restrictions' | 'funding' | 'compliance' | 'monetary' | 'ceilings' | 'audit' | 'staff'
export type Role = 'public' | 'authenticated' | 'kyc_verified' | 'distributor' | 'bank_indonesia' | 'auditor'

type Shell = 'institutional' | 'retail'

interface RoleConfig {
  label: string
  shell: Shell | 'public'
  tabs: Tab[]
}

export const ROLES: Record<Role, RoleConfig> = {
  public: { label: 'Public', shell: 'public', tabs: [] },
  authenticated: { label: 'Retail Customer', shell: 'retail', tabs: ['identity'] },
  kyc_verified: { label: 'Retail Customer', shell: 'retail', tabs: ['identity', 'wallet', 'transfer'] },
  distributor: { label: 'Distributor', shell: 'institutional', tabs: ['approval', 'restrictions', 'funding', 'compliance'] },
  bank_indonesia: { label: 'Bank Indonesia', shell: 'institutional', tabs: ['staff', 'ceilings', 'monetary', 'compliance'] },
  auditor: { label: 'Auditor', shell: 'institutional', tabs: ['audit', 'compliance'] },
}

export const TAB_META: Record<Tab, { label: string }> = {
  identity: { label: 'Subject onboarding' },
  wallet: { label: 'Wallet' },
  transfer: { label: 'Pay' },
  approval: { label: 'Subject approval' },
  restrictions: { label: 'Restrictions' },
  funding: { label: 'Reserve and float' },
  compliance: { label: 'Compliance' },
  ceilings: { label: 'CDD ceilings' },
  monetary: { label: 'Monetary operations' },
  audit: { label: 'Subject record' },
  staff: { label: 'Staff roles' },
}

function routeFor(shell: Shell, tab: Tab) {
  if (shell === 'retail') {
    return ({ identity: 'identity', wallet: 'wallet', transfer: 'transfer' } as Partial<Record<Tab, string>>)[tab] ?? 'home'
  }
  return ({ approval: 'approval', restrictions: 'restrictions', funding: 'funding', compliance: 'compliance', monetary: 'monetary', ceilings: 'ceilings', audit: 'audit', staff: 'staff' } as Partial<Record<Tab, string>>)[tab] ?? 'overview'
}

function navigate(shell: Shell, tab: Tab) {
  if (typeof window !== 'undefined') window.location.hash = `#/${shell}/${routeFor(shell, tab)}`
}

function tabFromHash(hash: string): Tab | undefined {
  const path = hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  if (path[0] === 'retail') {
    return ({ 'identity': 'identity', 'wallet': 'wallet', 'transfer': 'transfer' } as Record<string, Tab>)[path[1] ?? '']
  }
  if (path[0] === 'institutional') {
    return ({ 'approval': 'approval', 'restrictions': 'restrictions', 'funding': 'funding', 'compliance': 'compliance', 'monetary': 'monetary', 'ceilings': 'ceilings', 'audit': 'audit', 'staff': 'staff' } as Record<string, Tab>)[path[1] ?? '']
  }
  return undefined
}

function roleFrom(value: string): Role | undefined {
  return value in ROLES && value !== 'public' ? value as Role : undefined
}

export default function App() {
  const [role, setRole] = useState<Role>('public')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [sessionUser, setSessionUser] = useState('')
  const [authError, setAuthError] = useState('')
  const [sessionLoading, setSessionLoading] = useState(() => hasAccessToken())
  const [tab, setTab] = useState<Tab>(() => tabFromHash(typeof window === 'undefined' ? '' : window.location.hash) ?? 'identity')

  function handleLogout() {
    setAccessToken('')
    setRole('public')
    setSessionUser('')
    setTab('identity')
    setSessionLoading(false)
    if (typeof window !== 'undefined') window.location.hash = '#/login'
  }

  useEffect(() => onUnauthorized(handleLogout), [])

  useEffect(() => {
    const onHashChange = () => {
      const next = tabFromHash(window.location.hash)
      if (next) setTab(next)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    if (!hasAccessToken()) { setSessionLoading(false); return }
    getMe()
      .then(me => {
        const nextRole = roleFrom(me.role)
        if (!nextRole) throw new Error('Account role is not recognized.')
        setSessionUser(me.username)
        setRole(nextRole)
        const nextTab = tabFromHash(window.location.hash) ?? ROLES[nextRole].tabs[0]
        setTab(ROLES[nextRole].tabs.includes(nextTab) ? nextTab : ROLES[nextRole].tabs[0])
      })
      .catch(() => handleLogout())
      .finally(() => setSessionLoading(false))
  }, [])

  async function handleLogin(event: FormEvent) {
    event.preventDefault()
    setAuthError('')
    try {
      const res = await login({ username, password })
      setAccessToken(res.access_token)
      const me = await getMe()
      const nextRole = roleFrom(me.role)
      if (!nextRole) throw new Error('Account role is not recognized.')
      setSessionUser(me.username)
      setRole(nextRole)
      setPassword('')
      const nextTab = tabFromHash(window.location.hash) ?? ROLES[nextRole].tabs[0]
      setTab(ROLES[nextRole].tabs.includes(nextTab) ? nextTab : ROLES[nextRole].tabs[0])
      const nextShell = ROLES[nextRole].shell === 'public' ? 'retail' : ROLES[nextRole].shell
      navigate(nextShell, ROLES[nextRole].tabs.includes(nextTab) ? nextTab : ROLES[nextRole].tabs[0])
    } catch (err) {
      setAuthError(getErrorMessage(err))
    }
  }

  const cfg = ROLES[role]
  const allowedTabs = cfg.tabs
  const view = allowedTabs.includes(tab) ? tab : undefined

  if (sessionLoading) {
    return <div className="auth-shell"><LoadingSkeleton kind="form" label="Loading session" rows={3} /></div>
  }

  if (role === 'public') {
    return (
      <div className="auth-shell">
        <main className="auth-card" aria-labelledby="sign-in-title">
          <h1 id="sign-in-title">Sign in</h1>
          <form className="auth-form" onSubmit={handleLogin}>
            <label className="app-label" htmlFor="login-username"><span>Username</span><input id="login-username" className="app-input" value={username} onChange={event => setUsername(event.target.value)} autoComplete="username" required /></label>
            <label className="app-label" htmlFor="login-password"><span>Password</span><input id="login-password" className="app-input" value={password} onChange={event => setPassword(event.target.value)} type="password" autoComplete="current-password" required /></label>
            {authError && <div className="banner error" role="alert">{authError}</div>}
            <button type="submit" className="primary-button">Sign in</button>
          </form>
        </main>
      </div>
    )
  }

  const shell: Shell = cfg.shell === 'public' ? 'retail' : cfg.shell

  return (
    <div className={`app-shell ${shell}-shell`}>
      <header className="app-header">
        <div className="topbar">
          <div className="brand-block">
            <div><strong className="brand-wordmark">bi-coin</strong><span>Digital Rupiah</span></div>
          </div>
          <div className="header-context" aria-label="Session context">
            <div><span>Signed in</span><strong>{sessionUser}</strong></div>
            <div><span>Role</span><strong>{cfg.label}</strong></div>
          </div>
          <div className="topbar-actions">
            <button className="secondary-button" onClick={handleLogout}>Sign out</button>
          </div>
        </div>
        <nav className="nav-tabs" aria-label={`${cfg.label} workspace navigation`}>
          {allowedTabs.map(nextTab => (
            <button key={nextTab} className={`nav-tab${tab === nextTab ? ' active' : ''}`} aria-current={tab === nextTab ? 'page' : undefined} onClick={() => { setTab(nextTab); navigate(shell, nextTab) }}>
              {TAB_META[nextTab].label}
            </button>
          ))}
        </nav>
      </header>

      <main className="app-main" id="main-content">

        <section className="workspace-shell" aria-live="polite">
          <div className="workspace-layout">
            <div className="workspace-main">
              {cfg.tabs.length === 0 && <p className="muted">This role has no workspace.</p>}
              {view && <Workspace role={role} section={view} />}
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
