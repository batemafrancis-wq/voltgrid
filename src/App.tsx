import { useState } from 'react'
import { Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { StatusMessage } from './components/StatusMessage'
import { WorkspaceControls } from './components/WorkspaceControls'
import { useAuth } from './lib/useAuth'
import { requireSupabase } from './lib/supabase'
import { DashboardPage } from './pages/DashboardPage'
import {
  CatalogPage,
  HomePage,
  LoginPage,
  ProfilePage,
  RegisterPage,
  ServicesPage,
  SetPasswordPage,
  SitemapPage,
} from './pages/PublicPages'

function Shell() {
  const { profile, session } = useAuth()
  const navigate = useNavigate()
  const [logoutError, setLogoutError] = useState('')

  async function signOut() {
    setLogoutError('')
    const { error } = await requireSupabase().auth.signOut()
    if (error) {
      setLogoutError(error.message)
      return
    }
    navigate('/login', { replace: true })
  }

  return (
    <div className="app-shell">
      <div className="topbar">
        <div className="brand-block">
          <Link className="status-badge" to="/">VOLTGRID UG</Link>
          <span className="meta-text">Business electricity services</span>
        </div>
        <div className="topbar-actions">
          <WorkspaceControls />
          {profile ? (
            <>
              <span className="user-chip"><strong>{profile.owner_name}</strong><small>{profile.role}</small></span>
              <Link className="secondary-btn" to="/profile">Account</Link>
              <button className="secondary-btn" type="button" onClick={() => void signOut()}>Sign out</button>
            </>
          ) : session ? (
            <button className="secondary-btn" type="button" onClick={() => void signOut()}>Sign out</button>
          ) : (
            <>
              <Link to="/login">Sign in</Link>
              <Link className="secondary-btn" to="/register">Create account</Link>
            </>
          )}
        </div>
      </div>
      <header className="main-header">
        <Link className="brand" to="/" aria-label="VoltGrid home">
          <span className="brand-mark">V</span>
          <span><span className="brand-name">VoltGrid<span>UG</span></span><small className="brand-subtitle">Small-business electricity portal</small></span>
        </Link>
        <nav className="public-navigation" aria-label="Main navigation">
          <Link to="/">Home</Link>
          <Link to="/catalog">Products &amp; prices</Link>
          <Link to="/services">Customer service</Link>
          {profile && <Link to="/dashboard">Workspace</Link>}
        </nav>
      </header>
      {logoutError && <StatusMessage tone="error">{logoutError}</StatusMessage>}
      <main className="portal-main" id="main-content"><Outlet /></main>
      <footer className="portal-footer">
        <span>VoltGrid UG · Business electricity services</span>
        <Link to="/sitemap">Portal sitemap</Link>
      </footer>
    </div>
  )
}

function RequireAccount() {
  const { session, profile, ready, profileError } = useAuth()
  const location = useLocation()
  if (!ready) return <section className="page-section"><p className="muted">Checking your account…</p></section>
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (profileError) return <section className="page-section"><StatusMessage tone="error">{profileError}</StatusMessage></section>
  if (!profile) return <Navigate to="/login" replace />
  return <Outlet />
}

function SignInRedirect() {
  const { session, profile, ready } = useAuth()
  if (!ready) return <section className="page-section"><p className="muted">Loading…</p></section>
  return session && profile ? <Navigate to="/dashboard" replace /> : <LoginPage />
}

export default function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<HomePage />} />
        <Route path="catalog" element={<CatalogPage />} />
        <Route path="services" element={<ServicesPage />} />
        <Route path="sitemap" element={<SitemapPage />} />
        <Route path="login" element={<SignInRedirect />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="set-password" element={<SetPasswordPage />} />
        <Route element={<RequireAccount />}>
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

function NotFound() {
  return <section className="auth-card"><p className="eyebrow">404</p><h1>Page not found</h1><p className="muted">The page you requested does not exist.</p><Link className="primary-btn" to="/">Return home</Link></section>
}
