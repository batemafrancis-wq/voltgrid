import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth, type Profile } from '../lib/useAuth'
import { formatUgx, getErrorMessage, requireSupabase } from '../lib/supabase'

interface SearchResult {
  id: string
  icon: string
  title: string
  subtitle: string
  to: string
}

interface WorkspaceNotification {
  id: string
  icon: string
  title: string
  message: string
  time: string
  to: string
}

const themeKey = 'voltgrid-theme'

function preferredTheme(): 'dark' | 'light' {
  try {
    const savedTheme = window.localStorage.getItem(themeKey)
    if (savedTheme === 'dark' || savedTheme === 'light') return savedTheme
  } catch (reason) {
    console.error('Could not read the saved theme preference.', reason)
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function checkedRows<T>(result: { data: T[] | null; error: { message: string } | null }) {
  if (result.error) throw new Error(result.error.message)
  return result.data ?? []
}

async function findResults(profile: Profile, query: string): Promise<SearchResult[]> {
  const term = query.trim().replace(/[%_*]/g, ' ').trim().slice(0, 80)
  if (term.length < 2) return []
  const pattern = `%${term}%`
  const client = requireSupabase()
  const results: SearchResult[] = []

  if (profile.role === 'admin') {
    const [businessNames, ownerNames, emails, complaintIds, issueTypes] = await Promise.all([
      client.from('profiles').select('id,business_name,owner_name,email').eq('role', 'customer').ilike('business_name', pattern).limit(5),
      client.from('profiles').select('id,business_name,owner_name,email').eq('role', 'customer').ilike('owner_name', pattern).limit(5),
      client.from('profiles').select('id,business_name,owner_name,email').eq('role', 'customer').ilike('email', pattern).limit(5),
      client.from('complaints').select('complaint_id,issue_category,status').ilike('complaint_id', pattern).limit(5),
      client.from('complaints').select('complaint_id,issue_category,status').ilike('issue_category', pattern).limit(5),
    ])
    const seenPeople = new Set<string>()
    for (const person of [...checkedRows(businessNames), ...checkedRows(ownerNames), ...checkedRows(emails)]) {
      if (seenPeople.has(person.id)) continue
      seenPeople.add(person.id)
      results.push({
        id: `person-${person.id}`,
        icon: '👤',
        title: person.business_name,
        subtitle: `${person.owner_name} · ${person.email}`,
        to: '/dashboard#admin-customers',
      })
    }
    const seenComplaints = new Set<string>()
    for (const complaint of [...checkedRows(complaintIds), ...checkedRows(issueTypes)]) {
      if (seenComplaints.has(complaint.complaint_id)) continue
      seenComplaints.add(complaint.complaint_id)
      results.push({
        id: `complaint-${complaint.complaint_id}`,
        icon: '⚠️',
        title: `${complaint.issue_category} · ${complaint.complaint_id}`,
        subtitle: complaint.status,
        to: '/dashboard#admin-complaints',
      })
    }
  } else if (profile.role === 'customer') {
    const [billIds, billingPeriods, complaintIds, issueTypes] = await Promise.all([
      client.from('bills').select('bill_id,billing_period,amount_due,status').ilike('bill_id', pattern).limit(5),
      client.from('bills').select('bill_id,billing_period,amount_due,status').ilike('billing_period', pattern).limit(5),
      client.from('complaints').select('complaint_id,issue_category,status').ilike('complaint_id', pattern).limit(5),
      client.from('complaints').select('complaint_id,issue_category,status').ilike('issue_category', pattern).limit(5),
    ])
    const seenBills = new Set<string>()
    for (const bill of [...checkedRows(billIds), ...checkedRows(billingPeriods)]) {
      if (seenBills.has(bill.bill_id)) continue
      seenBills.add(bill.bill_id)
      results.push({
        id: `bill-${bill.bill_id}`,
        icon: '💳',
        title: `Bill · ${bill.billing_period}`,
        subtitle: `${bill.bill_id} · ${formatUgx(bill.amount_due)} · ${bill.status}`,
        to: '/dashboard#customer-bills',
      })
    }
    const seenComplaints = new Set<string>()
    for (const complaint of [...checkedRows(complaintIds), ...checkedRows(issueTypes)]) {
      if (seenComplaints.has(complaint.complaint_id)) continue
      seenComplaints.add(complaint.complaint_id)
      results.push({
        id: `complaint-${complaint.complaint_id}`,
        icon: '⚠️',
        title: `${complaint.issue_category} · ${complaint.complaint_id}`,
        subtitle: complaint.status,
        to: '/dashboard#customer-complaints',
      })
    }
  } else {
    const [jobIds, issues, locations] = await Promise.all([
      client.from('jobs').select('job_id,issue,location,status').ilike('job_id', pattern).limit(5),
      client.from('jobs').select('job_id,issue,location,status').ilike('issue', pattern).limit(5),
      client.from('jobs').select('job_id,issue,location,status').ilike('location', pattern).limit(5),
    ])
    const seenJobs = new Set<string>()
    for (const job of [...checkedRows(jobIds), ...checkedRows(issues), ...checkedRows(locations)]) {
      if (seenJobs.has(job.job_id)) continue
      seenJobs.add(job.job_id)
      results.push({
        id: `job-${job.job_id}`,
        icon: '🔧',
        title: `${job.issue} · ${job.job_id}`,
        subtitle: `${job.location} · ${job.status}`,
        to: '/dashboard#wireman-job-board',
      })
    }
  }

  return results.slice(0, 10)
}

async function loadNotifications(profile: Profile): Promise<WorkspaceNotification[]> {
  const client = requireSupabase()
  const notifications: WorkspaceNotification[] = []

  if (profile.role === 'admin') {
    const recent = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
    const [customers, complaints, pendingStaff] = await Promise.all([
      client.from('profiles').select('id,business_name,created_at').eq('role', 'customer').gte('created_at', recent).order('created_at', { ascending: false }).limit(5),
      client.from('complaints').select('complaint_id,issue_category,customer_id,date_reported').in('status', ['Pending', 'In Progress']).order('date_reported', { ascending: false }).limit(5),
      client.from('profiles').select('id,owner_name,email,created_at').in('role', ['admin', 'wireman']).eq('account_status', 'Pending').order('created_at', { ascending: false }).limit(3),
    ])
    for (const customer of checkedRows(customers)) {
      notifications.push({
        id: `customer-${customer.id}`,
        icon: '👤',
        title: 'New customer registered',
        message: `A new customer account was created for ${customer.business_name}.`,
        time: customer.created_at,
        to: '/dashboard#admin-customers',
      })
    }
    for (const complaint of checkedRows(complaints)) {
      notifications.push({
        id: `complaint-${complaint.complaint_id}`,
        icon: '⚠️',
        title: `Complaint needs attention: ${complaint.issue_category}`,
        message: `Request ${complaint.complaint_id} is awaiting review.`,
        time: complaint.date_reported,
        to: '/dashboard#admin-complaints',
      })
    }
    for (const staff of checkedRows(pendingStaff)) {
      notifications.push({
        id: `staff-${staff.id}`,
        icon: '🔑',
        title: 'Pending staff activation',
        message: `${staff.owner_name} (${staff.email}) is awaiting account setup.`,
        time: staff.created_at,
        to: '/dashboard#admin-staff',
      })
    }
  } else if (profile.role === 'customer') {
    const [bills, complaints] = await Promise.all([
      client.from('bills').select('bill_id,billing_period,amount_due,due_date').eq('status', 'Unpaid').order('due_date', { ascending: true }).limit(5),
      client.from('complaints').select('complaint_id,issue_category,status,date_reported').order('date_reported', { ascending: false }).limit(5),
    ])
    for (const bill of checkedRows(bills)) {
      notifications.push({
        id: `bill-${bill.bill_id}`,
        icon: '💳',
        title: `Payment due: ${bill.billing_period}`,
        message: `${formatUgx(bill.amount_due)} is due ${bill.due_date}.`,
        time: bill.due_date,
        to: '/dashboard#customer-bills',
      })
    }
    for (const complaint of checkedRows(complaints)) {
      notifications.push({
        id: `complaint-${complaint.complaint_id}`,
        icon: complaint.status === 'Resolved' ? '✅' : '⏳',
        title: `${complaint.status === 'Resolved' ? 'Complaint resolved' : 'Complaint update'}: ${complaint.issue_category}`,
        message: `${complaint.complaint_id} · reported ${new Date(complaint.date_reported).toLocaleDateString()}.`,
        time: complaint.date_reported,
        to: '/dashboard#customer-complaints',
      })
    }
  } else {
    const [jobs, inquiries] = await Promise.all([
      client.from('jobs').select('job_id,issue,scheduled_for').eq('status', 'Assigned').order('scheduled_for', { ascending: true }).limit(5),
      client.from('wireman_inquiries').select('inquiry_id,topic,created_at').eq('status', 'Open').is('wireman_id', null).order('created_at', { ascending: true }).limit(5),
    ])
    for (const job of checkedRows(jobs)) {
      notifications.push({
        id: `job-${job.job_id}`,
        icon: '🔧',
        title: 'New job assigned',
        message: `${job.issue} is scheduled for ${new Date(job.scheduled_for).toLocaleString()}.`,
        time: job.scheduled_for,
        to: '/dashboard#wireman-job-board',
      })
    }
    for (const inquiry of checkedRows(inquiries)) {
      notifications.push({
        id: `inquiry-${inquiry.inquiry_id}`,
        icon: '📞',
        title: 'Open callback request',
        message: `A customer requested help about ${inquiry.topic}.`,
        time: inquiry.created_at,
        to: '/dashboard#wireman-inquiries',
      })
    }
  }

  return notifications.sort((a, b) => Date.parse(b.time) - Date.parse(a.time)).slice(0, 10)
}

function WorkspaceSearch({ profile }: { profile: Profile }) {
  const [query, setQuery] = useState('')
  const [response, setResponse] = useState<{
    query: string
    results: SearchResult[]
    error: string
    loading: boolean
  }>({ query: '', results: [], error: '', loading: false })

  useEffect(() => {
    let active = true
    const term = query.trim()
    if (term.length < 2) return () => { active = false }
    const timeout = window.setTimeout(() => {
      void findResults(profile, term)
        .then((items) => {
          if (!active) return
          setResponse({ query: term, results: items, error: '', loading: false })
        })
        .catch((reason: unknown) => {
          if (!active) return
          setResponse({ query: term, results: [], error: getErrorMessage(reason), loading: false })
        })
    }, 250)

    return () => {
      active = false
      window.clearTimeout(timeout)
    }
  }, [profile, query])

  const term = query.trim()
  const responseIsCurrent = response.query === term
  const results = responseIsCurrent ? response.results : []
  const error = responseIsCurrent ? response.error : ''
  const loading = term.length >= 2 && (!responseIsCurrent || response.loading)

  return (
    <div className="global-search">
      <label className="sr-only" htmlFor="workspace-search">Search your workspace</label>
      <input
        id="workspace-search"
        type="search"
        value={query}
        maxLength={80}
        autoComplete="off"
        placeholder="Search…"
        aria-label="Search your workspace"
        aria-controls="workspace-search-results"
        onChange={(event) => {
          const value = event.target.value
          const nextTerm = value.trim()
          setQuery(value)
          setResponse({ query: nextTerm, results: [], error: '', loading: nextTerm.length >= 2 })
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setQuery('')
        }}
      />
      {query.trim().length >= 2 && (
        <div className="workspace-search-results" id="workspace-search-results" role="listbox" aria-label="Search results">
          {loading ? <p className="search-no-results">Searching…</p>
            : error ? <p className="search-no-results">Search failed: {error}</p>
              : results.length === 0 ? <p className="search-no-results">No results found.</p>
                : results.map((result) => (
                  <Link className="workspace-search-result" key={result.id} to={result.to} role="option" onClick={() => setQuery('')}>
                    <span aria-hidden="true">{result.icon}</span>
                    <span><strong>{result.title}</strong><small>{result.subtitle}</small></span>
                  </Link>
                ))}
        </div>
      )}
    </div>
  )
}

function NotificationMenu({ profile }: { profile: Profile }) {
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState<WorkspaceNotification[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const containerRef = useRef<HTMLDivElement>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setNotifications(await loadNotifications(profile))
    } catch (reason) {
      setError(getErrorMessage(reason))
    } finally {
      setLoading(false)
    }
  }, [profile])

  useEffect(() => {
    void Promise.resolve().then(refresh)
  }, [refresh])

  useEffect(() => {
    function closeOutside(event: MouseEvent) {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('mousedown', closeOutside)
    return () => document.removeEventListener('mousedown', closeOutside)
  }, [])

  return (
    <div className="workspace-notifications" ref={containerRef}>
      <button
        className="notification-bell"
        type="button"
        aria-label="Notifications"
        aria-expanded={open}
        aria-controls="notification-panel"
        onClick={() => setOpen((value) => !value)}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {notifications.length > 0 && <span className="notification-badge">{notifications.length > 9 ? '9+' : notifications.length}</span>}
      </button>
      {open && (
        <div className="notification-panel open" id="notification-panel">
          <div className="notification-panel-header">
            <h3>Notifications</h3>
            {notifications.length > 0 && <button className="text-button" type="button" onClick={() => setNotifications([])}>Mark all read</button>}
          </div>
          {loading ? <p className="notification-empty">Loading notifications…</p>
            : error ? <p className="notification-empty" role="alert">{error}</p>
              : notifications.length === 0 ? <p className="notification-empty">No notifications right now.</p>
                : notifications.map((notification) => (
                  <Link className="notification-item unread" key={notification.id} to={notification.to} onClick={() => setOpen(false)}>
                    <span className="notification-item-icon" aria-hidden="true">{notification.icon}</span>
                    <span className="notification-item-content">
                      <strong>{notification.title}</strong>
                      <p>{notification.message}</p>
                      <small>{new Date(notification.time).toLocaleString()}</small>
                    </span>
                  </Link>
                ))}
          {!loading && !error && <button className="text-button notification-refresh" type="button" onClick={() => void refresh()}>Refresh</button>}
        </div>
      )}
    </div>
  )
}

function ThemeToggle() {
  const [theme, setTheme] = useState(preferredTheme)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    const metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (metaTheme) metaTheme.content = theme === 'dark' ? '#0f172a' : '#64131e'
    try {
      window.localStorage.setItem(themeKey, theme)
    } catch (reason) {
      console.error('Could not save the theme preference.', reason)
    }
  }, [theme])

  return (
    <button
      className="theme-toggle"
      type="button"
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={theme === 'dark'}
      title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
    >
      {theme === 'dark' ? (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="5" /><path d="M12 1v2m0 18v2M4.22 4.22l1.42 1.42m12.72 12.72 1.42 1.42M1 12h2m18 0h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      )}
    </button>
  )
}

export function WorkspaceControls() {
  const { profile } = useAuth()
  const canSearchWorkspace = profile?.account_status === 'Active' && !profile.must_change_password

  return (
    <div className="workspace-controls">
      {canSearchWorkspace && profile && <>
        <WorkspaceSearch key={profile.id} profile={profile} />
        <NotificationMenu profile={profile} />
      </>}
      <ThemeToggle />
    </div>
  )
}
