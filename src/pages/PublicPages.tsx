import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { getLocalDateTimeMin } from '../lib/dateTime'
import { useAuth } from '../lib/useAuth'
import { formatUgx, getErrorMessage, isSupabaseConfigured, requireSupabase } from '../lib/supabase'
import { StatusMessage } from '../components/StatusMessage'

interface PublicWireman {
  wireman_id: string
  owner_name: string
  business_name: string
  average_rating: number
  completed_ratings: number
  service_rates: { service_type: string; rate_ugx: number }[]
}

export function HomePage() {
  const { profile } = useAuth()
  return (
    <>
      <section className="public-hero">
        <div className="hero-copy">
          <p className="eyebrow">VoltGrid UG · Business electricity services</p>
          <h1>Your electricity account, made easier to manage.</h1>
          <p>
            View bills, report a service issue, and follow its progress from one secure portal built
            for small businesses.
          </p>
          <div className="button-row">
            <Link className="primary-btn" to={profile ? '/dashboard' : '/login'}>
              {profile ? 'Open your dashboard' : 'Sign in to your account'}
            </Link>
            {!profile && (
              <Link className="outline-btn" to="/register">
                Create a customer account
              </Link>
            )}
            <Link className="outline-btn" to="/catalog">
              Browse products &amp; prices
            </Link>
          </div>
        </div>
        <aside className="hero-card">
          <span className="eyebrow">One place to</span>
          <ul className="feature-list">
            <li><span>01</span> Check bills and balances</li>
            <li><span>02</span> Report a supply issue</li>
            <li><span>03</span> Track service requests</li>
          </ul>
          <Link to="/sitemap">Explore the portal sitemap <span aria-hidden="true">→</span></Link>
        </aside>
      </section>
      <section className="public-section">
        <div className="section-heading">
          <p className="eyebrow">Customer services</p>
          <h2>The essentials for your business</h2>
        </div>
        <div className="card-grid">
          <article className="surface-card"><span className="service-number">01</span><h3>Understand your bills</h3><p>Review billing periods, electricity usage, due dates, and outstanding balances.</p></article>
          <article className="surface-card"><span className="service-number">02</span><h3>Report a service issue</h3><p>Share the issue type, location, and details so your request can be reviewed.</p></article>
          <article className="surface-card"><span className="service-number">03</span><h3>Follow request progress</h3><p>Check service status updates and support notes from your account.</p></article>
          <article className="surface-card"><span className="service-number">04</span><h3>Get service guidance</h3><p>Browse common service options or request a wireman callback.</p><Link to="/services">Visit customer service →</Link></article>
        </div>
      </section>
      {!isSupabaseConfigured && (
        <StatusMessage>
          The public portal is ready. Authentication and live account data will be available after
          the Supabase project is configured.
        </StatusMessage>
      )}
    </>
  )
}

export function LoginPage() {
  const { session, profile } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (session && profile) return <Navigate to="/dashboard" replace />

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    setBusy(true)
    try {
      const client = requireSupabase()
      const { error: signInError } = await client.auth.signInWithPassword({ email, password })
      if (signInError) throw signInError
      navigate('/dashboard', { replace: true })
    } catch (reason) {
      setError(getErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  async function requestPasswordReset() {
    setError('')
    setMessage('')
    if (!email.trim()) {
      setError('Enter your account email first.')
      return
    }
    setBusy(true)
    try {
      const client = requireSupabase()
      const { error: resetError } = await client.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/set-password`,
      })
      if (resetError) throw resetError
      setMessage('If the address belongs to an account, a password reset email has been sent.')
    } catch (reason) {
      setError(getErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="auth-card">
      <p className="eyebrow">Secure account access</p>
      <h1>Sign in</h1>
      <p className="muted">Access your VoltGrid workspace.</p>
      {!isSupabaseConfigured && (
        <StatusMessage tone="error">
          Configure <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> before
          signing in.
        </StatusMessage>
      )}
      {error && <StatusMessage tone="error">{error}</StatusMessage>}
      {message && <StatusMessage tone="success">{message}</StatusMessage>}
      <form className="form-stack" onSubmit={signIn}>
        <label>Email<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
        <button className="primary-btn" type="submit" disabled={busy || !isSupabaseConfigured}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <button className="text-button" type="button" disabled={busy || !isSupabaseConfigured} onClick={() => void requestPasswordReset()}>
        Forgot your password?
      </button>
      <p className="auth-footer">New customer? <Link to="/register">Create an account</Link></p>
    </section>
  )
}

export function RegisterPage() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (session) return <Navigate to="/dashboard" replace />

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    setBusy(true)
    const form = new FormData(event.currentTarget)
    const password = String(form.get('password') ?? '')
    const confirmation = String(form.get('password_confirmation') ?? '')
    if (password.length < 10) {
      setError('Use a password with at least 10 characters.')
      setBusy(false)
      return
    }
    if (password !== confirmation) {
      setError('The passwords do not match.')
      setBusy(false)
      return
    }
    try {
      const client = requireSupabase()
      const { data, error: registrationError } = await client.auth.signUp({
        email: String(form.get('email') ?? '').trim().toLowerCase(),
        password,
        options: {
          data: {
            owner_name: String(form.get('owner_name') ?? '').trim(),
            business_name: String(form.get('business_name') ?? '').trim(),
            business_type: String(form.get('business_type') ?? 'Other'),
            meter_number: String(form.get('meter_number') ?? '').trim(),
            phone: String(form.get('phone') ?? '').trim(),
          },
        },
      })
      if (registrationError) throw registrationError
      if (data.session) {
        navigate('/dashboard', { replace: true })
      } else {
        setMessage('Account created. Check your email to confirm the address before signing in.')
      }
    } catch (reason) {
      setError(getErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="auth-card auth-card-wide">
      <p className="eyebrow">Customer registration</p>
      <h1>Create an account</h1>
      {!isSupabaseConfigured && <StatusMessage tone="error">Add your Supabase project URL and anon key to enable registration.</StatusMessage>}
      {error && <StatusMessage tone="error">{error}</StatusMessage>}
      {message && <StatusMessage tone="success">{message}</StatusMessage>}
      <form className="form-stack" onSubmit={register}>
        <div className="form-grid">
          <label>Business name<input name="business_name" autoComplete="organization" required maxLength={120} /></label>
          <label>Account owner<input name="owner_name" autoComplete="name" required maxLength={100} /></label>
          <label>Business type<select name="business_type" defaultValue="Retail Shop"><option>Retail Shop</option><option>Salon</option><option>Restaurant</option><option>Other</option></select></label>
          <label>Meter number<input name="meter_number" required maxLength={30} /></label>
          <label>Email<input name="email" type="email" autoComplete="email" required maxLength={190} /></label>
          <label>Phone<input name="phone" type="tel" autoComplete="tel" required maxLength={25} /></label>
          <label>Password<input name="password" type="password" autoComplete="new-password" minLength={10} required /></label>
          <label>Confirm password<input name="password_confirmation" type="password" autoComplete="new-password" minLength={10} required /></label>
        </div>
        <button className="primary-btn" disabled={busy || !isSupabaseConfigured}>{busy ? 'Creating account…' : 'Create customer account'}</button>
      </form>
      <p className="auth-footer">Already registered? <Link to="/login">Sign in</Link></p>
    </section>
  )
}

export function SetPasswordPage() {
  const { session, profile, ready, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (ready && !session) return <Navigate to="/login" replace />

  async function setPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const form = new FormData(event.currentTarget)
    const password = String(form.get('password') ?? '')
    if (password.length < 10 || password !== form.get('password_confirmation')) {
      setError('Use matching passwords with at least 10 characters.')
      setBusy(false)
      return
    }
    try {
      const client = requireSupabase()
      const { error: passwordError } = await client.auth.updateUser({ password })
      if (passwordError) throw passwordError
      if (profile?.role !== 'customer' && profile?.account_status === 'Pending') {
        const { error: activationError } = await client.rpc('activate_staff')
        if (activationError) throw activationError
      }
      await refreshProfile()
      navigate('/dashboard', { replace: true })
    } catch (reason) {
      setError(getErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="auth-card">
      <p className="eyebrow">Account security</p>
      <h1>Set a new password</h1>
      {error && <StatusMessage tone="error">{error}</StatusMessage>}
      <form className="form-stack" onSubmit={setPassword}>
        <label>New password<input name="password" type="password" minLength={10} autoComplete="new-password" required /></label>
        <label>Confirm password<input name="password_confirmation" type="password" minLength={10} autoComplete="new-password" required /></label>
        <button className="primary-btn" disabled={busy || !session}>{busy ? 'Saving…' : 'Save password'}</button>
      </form>
    </section>
  )
}

export function CatalogPage() {
  const services = [
    ['House wiring', 'Professional wiring and installation support.'],
    ['Fault diagnosis', 'Inspection and troubleshooting for electrical faults.'],
    ['Socket / switch installation', 'Installation or replacement of outlets and switches.'],
    ['Lighting installation', 'Indoor and outdoor lighting installation.'],
    ['Distribution board work', 'Inspection and repair of distribution boards.'],
    ['Meter inspection', 'Meter and connection inspection assistance.'],
  ]
  return (
    <section className="page-section">
      <p className="eyebrow">Products &amp; prices</p>
      <h1>Electrical services</h1>
      <p className="section-lead">Request a quote from an active wireman. Prices are confirmed with the service provider before booking.</p>
      <div className="card-grid">{services.map(([name, description]) => <article className="surface-card" key={name}><span className="service-number">SERVICE</span><h2>{name}</h2><p>{description}</p><Link to="/services">Ask about this service →</Link></article>)}</div>
    </section>
  )
}

export function ServicesPage() {
  const { profile } = useAuth()
  const [directory, setDirectory] = useState<PublicWireman[]>([])
  const [directoryLoading, setDirectoryLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    async function loadDirectory() {
      if (!isSupabaseConfigured) {
        setDirectoryLoading(false)
        return
      }
      try {
        const { data, error: directoryError } = await requireSupabase().rpc('wireman_directory')
        if (directoryError) throw directoryError
        if (active) setDirectory((data ?? []) as PublicWireman[])
      } catch (reason) {
        if (active) setError(getErrorMessage(reason))
      } finally {
        if (active) setDirectoryLoading(false)
      }
    }
    void loadDirectory()
    return () => { active = false }
  }, [])

  async function requestCallback(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    if (!profile || profile.role !== 'customer') {
      setError('Sign in with a customer account to request a wireman callback.')
      return
    }
    setBusy(true)
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    try {
      const client = requireSupabase()
      const { error: insertError } = await client.from('wireman_inquiries').insert({
        customer_id: profile.id,
        topic: String(form.get('topic')),
        message: String(form.get('message')).trim(),
        callback_phone: String(form.get('callback_phone')).trim(),
      })
      if (insertError) throw insertError
      formElement.reset()
      setMessage('Your callback request has been sent.')
    } catch (reason) {
      setError(getErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  async function bookService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    if (!profile || profile.role !== 'customer') {
      setError('Sign in with a customer account to book a wireman.')
      return
    }
    setBusy(true)
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    try {
      const { error: bookingError } = await requireSupabase().rpc('book_job', {
        p_wireman_id: String(form.get('wireman_id')),
        p_issue: String(form.get('issue')).trim(),
        p_location: String(form.get('location')).trim(),
        p_priority: 'Routine',
        p_scheduled_for: new Date(String(form.get('scheduled_for'))).toISOString(),
        p_description: String(form.get('description')).trim(),
      })
      if (bookingError) throw bookingError
      formElement.reset()
      setMessage('Your wireman booking has been submitted.')
    } catch (reason) {
      setError(getErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="page-section">
      <p className="eyebrow">Customer service</p>
      <h1>How can we help?</h1>
      <p className="section-lead">Browse available wiremen, book electrical work, request a callback, or sign in to report a billing or supply issue.</p>
      {error && <StatusMessage tone="error">{error}</StatusMessage>}
      {message && <StatusMessage tone="success">{message}</StatusMessage>}
      <section className="public-section">
        <div className="section-heading">
          <p className="eyebrow">Field services</p>
          <h2>Available wiremen</h2>
        </div>
        {!isSupabaseConfigured ? (
          <StatusMessage>Configure Supabase to load the active wireman directory and service rates.</StatusMessage>
        ) : directoryLoading ? (
          <p className="muted">Loading wiremen…</p>
        ) : directory.length === 0 ? (
          <p className="empty-state">No active wiremen are available right now.</p>
        ) : (
          <div className="card-grid">
            {directory.map((wireman) => (
              <article className="surface-card" key={wireman.wireman_id}>
                <span className="service-number">WIREMAN</span>
                <h3>{wireman.owner_name}</h3>
                <p>{wireman.business_name} · ★ {wireman.average_rating} ({wireman.completed_ratings} ratings)</p>
                {wireman.service_rates.length > 0 ? (
                  <ul className="rate-list">
                    {wireman.service_rates.map((rate) => (
                      <li key={rate.service_type}>
                        <span>{rate.service_type}</span>
                        <strong>{formatUgx(rate.rate_ugx)}</strong>
                      </li>
                    ))}
                  </ul>
                ) : <p className="muted">Contact the wireman for a quote.</p>}
              </article>
            ))}
          </div>
        )}
      </section>
      {profile?.role === 'customer' ? (
        <>
          <form className="surface-card form-stack callback-form" onSubmit={bookService}>
            <h2>Book a wireman</h2>
            {directory.length === 0 ? <p className="muted">A booking cannot be made until an active wireman is available.</p> : (
              <>
                <label>Wireman<select name="wireman_id" required defaultValue=""><option value="" disabled>Choose a wireman</option>{directory.map((wireman) => <option value={wireman.wireman_id} key={wireman.wireman_id}>{wireman.owner_name} · ★ {wireman.average_rating}</option>)}</select></label>
                <label>Service needed<select name="issue" required defaultValue=""><option value="" disabled>Choose a service</option><option>House wiring</option><option>Fault diagnosis</option><option>Socket / switch installation</option><option>Lighting installation</option><option>Distribution board work</option><option>Meter inspection</option><option>Generator connection</option><option>Other electrical work</option></select></label>
                <label>Location<input name="location" maxLength={180} required /></label>
                <label>Preferred date and time<input name="scheduled_for" type="datetime-local" min={getLocalDateTimeMin()} required /></label>
                <label>Work details<textarea name="description" rows={4} maxLength={2000} required /></label>
                <button className="primary-btn" disabled={busy}>{busy ? 'Booking…' : 'Book service'}</button>
              </>
            )}
          </form>
          <form className="surface-card form-stack callback-form" onSubmit={requestCallback}>
            <h2>Request a wireman callback</h2>
            <label>Topic<select name="topic" defaultValue="Product question"><option>Product question</option><option>Service pricing</option><option>Connection question</option><option>Other</option></select></label>
            <label>Callback number<input name="callback_phone" type="tel" defaultValue={profile.phone} maxLength={25} required /></label>
            <label>How can we help?<textarea name="message" rows={4} maxLength={2000} required /></label>
            <button className="primary-btn" disabled={busy}>{busy ? 'Sending…' : 'Request a callback'}</button>
          </form>
        </>
      ) : (
        <div className="surface-card">
          <h2>Book or contact a wireman</h2>
          <p>Sign in with a customer account to book a wireman or request a callback.</p>
          <Link className="primary-btn" to="/login">Sign in</Link>
        </div>
      )}
    </section>
  )
}

export function SitemapPage() {
  return (
    <section className="page-section">
      <p className="eyebrow">Portal guide</p>
      <h1>Portal sitemap</h1>
      <div className="card-grid">
        <article className="surface-card"><h2>Public pages</h2><p><Link to="/">Home</Link> · <Link to="/catalog">Products &amp; prices</Link> · <Link to="/services">Customer service</Link></p></article>
        <article className="surface-card"><h2>Account access</h2><p><Link to="/login">Sign in</Link> · <Link to="/register">Customer registration</Link></p></article>
        <article className="surface-card"><h2>Workspaces</h2><p>Customers manage bills and requests; wiremen manage assigned jobs and callbacks; administrators manage operations.</p><Link to="/dashboard">Open workspace →</Link></article>
      </div>
    </section>
  )
}

export function ProfilePage() {
  const { profile, refreshProfile } = useAuth()
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [passwordNotice, setPasswordNotice] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [passwordBusy, setPasswordBusy] = useState(false)

  if (!profile) return <Navigate to="/login" replace />
  const currentProfile = profile

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    const form = new FormData(event.currentTarget)
    try {
      const client = requireSupabase()
      const { error: updateError } = await client
        .from('profiles')
        .update({
          business_name: String(form.get('business_name')).trim(),
          owner_name: String(form.get('owner_name')).trim(),
          business_type: String(form.get('business_type')),
          phone: String(form.get('phone')).trim(),
        })
        .eq('id', currentProfile.id)
      if (updateError) throw updateError
      await refreshProfile()
      setNotice('Your profile was updated.')
    } catch (reason) {
      setError(getErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPasswordError('')
    setPasswordNotice('')
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const currentPassword = String(form.get('current_password') ?? '')
    const password = String(form.get('new_password') ?? '')
    if (password.length < 10 || password !== form.get('password_confirmation')) {
      setPasswordError('Use matching new passwords with at least 10 characters.')
      return
    }

    setPasswordBusy(true)
    try {
      const client = requireSupabase()
      const { data, error: userError } = await client.auth.getUser()
      if (userError) throw userError
      if (!data.user?.email) throw new Error('Your account email could not be verified.')
      const { error: reauthenticationError } = await client.auth.signInWithPassword({
        email: data.user.email,
        password: currentPassword,
      })
      if (reauthenticationError) throw new Error('The current password is incorrect.')
      const { error: updateError } = await client.auth.updateUser({ password })
      if (updateError) throw updateError
      formElement.reset()
      setPasswordNotice('Your password was changed.')
    } catch (reason) {
      setPasswordError(getErrorMessage(reason))
    } finally {
      setPasswordBusy(false)
    }
  }

  return (
    <section className="auth-card auth-card-wide">
      <p className="eyebrow">Account settings</p>
      <h1>Your profile</h1>
      {error && <StatusMessage tone="error">{error}</StatusMessage>}
      {notice && <StatusMessage tone="success">{notice}</StatusMessage>}
      <form className="form-stack" onSubmit={saveProfile}>
        <div className="form-grid">
          <label>Business name<input name="business_name" maxLength={120} defaultValue={profile.business_name} required /></label>
          <label>Account owner<input name="owner_name" maxLength={100} defaultValue={profile.owner_name} required /></label>
          <label>Business type<select name="business_type" defaultValue={profile.business_type}><option>Retail Shop</option><option>Salon</option><option>Restaurant</option><option>Other</option></select></label>
          <label>Phone<input name="phone" type="tel" maxLength={25} defaultValue={profile.phone} /></label>
          <label>Email<input type="email" value={profile.email} readOnly /></label>
          <label>Meter number<input value={profile.meter_number ?? 'Not set'} readOnly /></label>
        </div>
        <button className="primary-btn" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
      </form>
      <hr />
      <h2>Change password</h2>
      {passwordError && <StatusMessage tone="error">{passwordError}</StatusMessage>}
      {passwordNotice && <StatusMessage tone="success">{passwordNotice}</StatusMessage>}
      <form className="form-stack" onSubmit={changePassword}>
        <label>Current password<input name="current_password" type="password" autoComplete="current-password" required /></label>
        <div className="form-grid">
          <label>New password<input name="new_password" type="password" minLength={10} autoComplete="new-password" required /></label>
          <label>Confirm new password<input name="password_confirmation" type="password" minLength={10} autoComplete="new-password" required /></label>
        </div>
        <button className="primary-btn" disabled={passwordBusy}>{passwordBusy ? 'Changing…' : 'Change password'}</button>
      </form>
    </section>
  )
}
