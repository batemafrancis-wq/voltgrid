import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { getLocalDateTimeMin } from '../lib/dateTime'
import { useAuth, type Profile } from '../lib/useAuth'
import { formatUgx, getErrorMessage, requireSupabase } from '../lib/supabase'
import { StatusMessage } from '../components/StatusMessage'

interface Bill {
  bill_id: string
  customer_id: string
  billing_period: string
  units_consumed: number
  amount_due: number
  due_date: string
  status: string
}

interface Complaint {
  complaint_id: string
  customer_id: string
  issue_category: string
  location: string
  description: string
  status: string
  admin_note: string | null
  date_reported: string
}

interface Job {
  job_id: string
  customer_id: string
  wireman_id: string
  issue: string
  location: string
  priority: string
  scheduled_for: string
  status: string
  description: string
  customer_rating?: number | null
  customer_rating_comment?: string | null
}

interface Inquiry {
  inquiry_id: number
  customer_id: string
  wireman_id: string | null
  topic: string
  message: string
  callback_phone: string
  status: string
  created_at: string
}

interface DirectoryEntry {
  wireman_id: string
  owner_name: string
  business_name: string
  average_rating: number
  completed_ratings: number
  service_rates: { service_type: string; rate_ugx: number }[]
}

interface ServiceRate {
  rate_id: number
  service_type: string
  rate_ugx: number
}

interface DashboardData {
  bills: Bill[]
  complaints: Complaint[]
  jobs: Job[]
  inquiries: Inquiry[]
  directory: DirectoryEntry[]
  customers: Profile[]
  wiremen: Profile[]
  admins: Profile[]
  rates: ServiceRate[]
  audit: { audit_id: number; actor_user_id: string | null; action: string; entity_type: string; entity_id: string | null; created_at: string }[]
  loginActivity: { actor_user_id: string | null; created_at: string }[]
}

const emptyData: DashboardData = {
  bills: [],
  complaints: [],
  jobs: [],
  inquiries: [],
  directory: [],
  customers: [],
  wiremen: [],
  admins: [],
  rates: [],
  audit: [],
  loginActivity: [],
}

function assertQuery<T>(result: { data: T | null; error: { message: string } | null }) {
  if (result.error) throw new Error(result.error.message)
  return result.data
}

export function DashboardPage() {
  const { profile, ready } = useAuth()
  const location = useLocation()
  const [data, setData] = useState(emptyData)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const reload = useCallback(async () => {
    if (!profile || profile.account_status !== 'Active') return
    setLoading(true)
    setError('')
    try {
      const client = requireSupabase()
      if (profile.role === 'customer') {
        const [bills, complaints, jobs, inquiries, directory, ratings] = await Promise.all([
          client.from('bills').select('*').order('due_date', { ascending: false }),
          client.from('complaints').select('*').order('date_reported', { ascending: false }),
          client.from('jobs').select('*').order('scheduled_for', { ascending: true }),
          client.from('wireman_inquiries').select('*').order('created_at', { ascending: false }),
          client.rpc('wireman_directory'),
          client.from('job_ratings').select('job_id'),
        ])
        const ratedJobs = new Set((assertQuery(ratings) ?? []).map((rating) => rating.job_id))
        setData({
          ...emptyData,
          bills: (assertQuery(bills) ?? []) as Bill[],
          complaints: (assertQuery(complaints) ?? []) as Complaint[],
          jobs: (assertQuery(jobs) ?? []).map((job) => ({
            ...job,
            already_rated: ratedJobs.has(job.job_id),
          })) as Job[],
          inquiries: (assertQuery(inquiries) ?? []) as Inquiry[],
          directory: (assertQuery(directory) ?? []) as DirectoryEntry[],
        })
      } else if (profile.role === 'wireman') {
        const [jobs, inquiries, rates, ratings] = await Promise.all([
          client.from('jobs').select('*').order('scheduled_for', { ascending: true }),
          client.from('wireman_inquiries').select('*').order('created_at', { ascending: false }),
          client.from('wireman_service_rates').select('rate_id,service_type,rate_ugx').order('service_type'),
          client.from('job_ratings').select('job_id,rating,comment'),
        ])
        const ratingsByJob = new Map((assertQuery(ratings) ?? []).map((rating) => [rating.job_id, rating]))
        setData({
          ...emptyData,
          jobs: (assertQuery(jobs) ?? []).map((job) => ({
            ...job,
            customer_rating: ratingsByJob.get(job.job_id)?.rating ?? null,
            customer_rating_comment: ratingsByJob.get(job.job_id)?.comment ?? null,
          })) as Job[],
          inquiries: (assertQuery(inquiries) ?? []) as Inquiry[],
          rates: (assertQuery(rates) ?? []) as ServiceRate[],
        })
      } else {
        const [profiles, bills, complaints, jobs, audit, loginActivity] = await Promise.all([
          client.from('profiles').select('*').order('created_at', { ascending: false }),
          client.from('bills').select('*').order('due_date', { ascending: false }),
          client.from('complaints').select('*').order('date_reported', { ascending: false }),
          client.from('jobs').select('*').order('scheduled_for', { ascending: true }),
          client.from('audit_logs').select('audit_id,actor_user_id,action,entity_type,entity_id,created_at').order('created_at', { ascending: false }).limit(50),
          client.from('audit_logs').select('actor_user_id,created_at').eq('action', 'auth.login.success').order('created_at', { ascending: false }).limit(500),
        ])
        const allProfiles = (assertQuery(profiles) ?? []) as Profile[]
        setData({
          ...emptyData,
          customers: allProfiles.filter((user) => user.role === 'customer'),
          wiremen: allProfiles.filter((user) => user.role === 'wireman'),
          admins: allProfiles.filter((user) => user.role === 'admin'),
          bills: (assertQuery(bills) ?? []) as Bill[],
          complaints: (assertQuery(complaints) ?? []) as Complaint[],
          jobs: (assertQuery(jobs) ?? []) as Job[],
          audit: (assertQuery(audit) ?? []) as DashboardData['audit'],
          loginActivity: (assertQuery(loginActivity) ?? []) as DashboardData['loginActivity'],
        })
      }
    } catch (reason) {
      setError(getErrorMessage(reason))
    } finally {
      setLoading(false)
    }
  }, [profile])

  useEffect(() => {
    if (ready) void Promise.resolve().then(reload)
  }, [ready, reload])

  useEffect(() => {
    if (!location.hash || loading) return
    const target = document.getElementById(location.hash.slice(1))
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [location.hash, loading])

  async function runAction(action: () => Promise<void>, successMessage: string) {
    setNotice('')
    setError('')
    try {
      await action()
      setNotice(successMessage)
      await reload()
    } catch (reason) {
      setError(getErrorMessage(reason))
    }
  }

  if (!ready) {
    return <section className="page-section"><p className="muted">Loading your workspace…</p></section>
  }
  if (!profile) {
    return <section className="page-section"><StatusMessage tone="error">Your profile could not be loaded. Sign out and try again, or contact an administrator.</StatusMessage></section>
  }
  if (profile.account_status !== 'Active') {
    return (
      <section className="auth-card">
        <p className="eyebrow">Account access</p>
        <h1>{profile.account_status === 'Pending' ? 'Account setup required' : 'Account suspended'}</h1>
        <p>{profile.account_status === 'Pending' ? 'Use the password setup link sent to your email to activate this account.' : 'Contact a VoltGrid administrator to restore access.'}</p>
      </section>
    )
  }
  if (loading) return <section className="page-section"><p className="muted">Loading your workspace…</p></section>

  return (
    <section className="page-section">
      {error && <StatusMessage tone="error">{error}</StatusMessage>}
      {notice && <StatusMessage tone="success">{notice}</StatusMessage>}
      {profile.must_change_password && (
        <StatusMessage tone="info">Update your password before continuing. <a href="/set-password">Set a new password</a></StatusMessage>
      )}
      {profile.role === 'customer' && <CustomerDashboard profile={profile} data={data} runAction={runAction} />}
      {profile.role === 'wireman' && <WiremanDashboard profile={profile} data={data} runAction={runAction} reload={reload} />}
      {profile.role === 'admin' && <AdminDashboard profile={profile} data={data} runAction={runAction} />}
      <div className="dashboard-actions"><button className="secondary-btn" type="button" onClick={() => void reload()}>Refresh workspace</button></div>
    </section>
  )
}

function CustomerDashboard({
  profile,
  data,
  runAction,
}: {
  profile: Profile
  data: DashboardData
  runAction: (action: () => Promise<void>, message: string) => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const outstanding = data.bills.filter((bill) => bill.status === 'Unpaid').reduce((sum, bill) => sum + Number(bill.amount_due), 0)
  const unratedJobs = data.jobs.filter((job) => job.status === 'Completed' && !(job as Job & { already_rated?: boolean }).already_rated)

  async function submitComplaint(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    await runAction(async () => {
      const client = requireSupabase()
      const id = `TKT-${crypto.randomUUID().replaceAll('-', '').slice(0, 8).toUpperCase()}`
      const { error } = await client.from('complaints').insert({
        complaint_id: id,
        customer_id: profile.id,
        issue_category: String(form.get('issue_category')),
        location: String(form.get('location')).trim(),
        description: String(form.get('description')).trim(),
      })
      if (error) throw error
      formElement.reset()
    }, 'Your service complaint was submitted.')
    setBusy(false)
  }

  async function recordPayment(billId: string) {
    await runAction(async () => {
      const { error } = await requireSupabase().rpc('record_demo_payment', { p_bill_id: billId })
      if (error) throw error
    }, 'Demo payment recorded. No real money was transferred.')
  }

  async function bookJob(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    await runAction(async () => {
      const { error } = await requireSupabase().rpc('book_job', {
        p_wireman_id: String(form.get('wireman_id')),
        p_issue: String(form.get('issue')).trim(),
        p_location: String(form.get('location')).trim(),
        p_priority: String(form.get('priority')),
        p_scheduled_for: new Date(String(form.get('scheduled_for'))).toISOString(),
        p_description: String(form.get('description')).trim(),
      })
      if (error) throw error
      formElement.reset()
    }, 'Your booking is confirmed.')
    setBusy(false)
  }

  return (
    <>
      <div className="dashboard-heading">
        <div><p className="eyebrow">Customer account</p><h1>Welcome, {profile.owner_name}</h1><p className="muted">{profile.business_name} · Meter {profile.meter_number}</p></div>
        <div className="metric-card"><span>Outstanding balance</span><strong>{formatUgx(outstanding)}</strong><small>{data.bills.filter((bill) => bill.status === 'Paid').length} bills paid</small></div>
      </div>
      <div className="metrics-grid">
        <Metric label="Bills" value={data.bills.length} />
        <Metric label="Open complaints" value={data.complaints.filter((item) => item.status !== 'Resolved').length} />
        <Metric label="Booked jobs" value={data.jobs.length} />
        <Metric label="Callback requests" value={data.inquiries.length} />
      </div>

      <div className="dashboard-grid">
        <section className="surface-card dashboard-panel" id="customer-bills">
          <div className="panel-heading"><div><p className="eyebrow">Account</p><h2>Your bills</h2></div></div>
          {data.bills.length === 0 ? <Empty>No bills on this account yet.</Empty> : (
            <div className="table-scroll"><table><thead><tr><th>Period</th><th>Usage</th><th>Amount</th><th>Due</th><th>Status</th><th /></tr></thead><tbody>
              {data.bills.map((bill) => <tr key={bill.bill_id}><td>{bill.billing_period}</td><td>{bill.units_consumed} kWh</td><td>{formatUgx(bill.amount_due)}</td><td>{bill.due_date}</td><td><Badge>{bill.status}</Badge></td><td>{bill.status === 'Unpaid' && <button className="action-btn" type="button" onClick={() => void recordPayment(bill.bill_id)}>Demo payment</button>}</td></tr>)}
            </tbody></table></div>
          )}
          <p className="field-hint">Demo payment only — this records a test transaction and does not transfer money.</p>
        </section>

        <section className="surface-card dashboard-panel">
          <div className="panel-heading"><div><p className="eyebrow">Customer service</p><h2>Report an issue</h2></div></div>
          <form className="form-stack" onSubmit={submitComplaint}>
            <label>Issue category<select name="issue_category" required><option>Power outage</option><option>Voltage fluctuation</option><option>Meter issue</option><option>Billing discrepancy</option><option>Other</option></select></label>
            <label>Location<input name="location" maxLength={255} required /></label>
            <label>Details<textarea name="description" rows={3} required /></label>
            <button className="primary-btn" disabled={busy}>{busy ? 'Submitting…' : 'Submit service request'}</button>
          </form>
        </section>
      </div>

      <section className="surface-card dashboard-panel" id="customer-complaints">
        <div className="panel-heading"><div><p className="eyebrow">Tracking</p><h2>Your service requests</h2></div></div>
        {data.complaints.length === 0 ? <Empty>No service requests submitted yet.</Empty> : (
          <div className="table-scroll"><table><thead><tr><th>Request</th><th>Issue</th><th>Location</th><th>Reported</th><th>Status</th><th>Admin note</th></tr></thead><tbody>
            {data.complaints.map((complaint) => <tr key={complaint.complaint_id}><td>{complaint.complaint_id}</td><td>{complaint.issue_category}</td><td>{complaint.location}</td><td>{new Date(complaint.date_reported).toLocaleDateString()}</td><td><Badge>{complaint.status}</Badge></td><td>{complaint.admin_note || '—'}</td></tr>)}
          </tbody></table></div>
        )}
      </section>

      <section className="surface-card dashboard-panel" id="customer-inquiries">
        <div className="panel-heading"><div><p className="eyebrow">Customer support</p><h2>Callback requests and chat</h2></div></div>
        {data.inquiries.length === 0
          ? <Empty>No callback requests yet. Use Customer service to request a wireman callback.</Empty>
          : <div className="card-grid">{data.inquiries.map((inquiry) => <article className="surface-card inquiry-card" key={inquiry.inquiry_id}>
            <div className="panel-heading"><h3>{inquiry.topic}</h3><Badge>{inquiry.status}</Badge></div>
            <p>{inquiry.message}</p><p className="muted">Callback: {inquiry.callback_phone}</p>
            {inquiry.status !== 'Open' && <InquiryChatThread inquiryId={inquiry.inquiry_id} />}
          </article>)}</div>}
      </section>

      <section className="surface-card dashboard-panel">
        <div className="panel-heading"><div><p className="eyebrow">Field services</p><h2>Book a wireman</h2></div></div>
        {data.directory.length === 0 ? <Empty>No active wiremen are available right now.</Empty> : (
          <form className="form-stack" onSubmit={bookJob}>
            <div className="form-grid">
              <label>Wireman<select name="wireman_id" required>{data.directory.map((wireman) => <option value={wireman.wireman_id} key={wireman.wireman_id}>{wireman.owner_name} · ★ {wireman.average_rating} ({wireman.completed_ratings} ratings)</option>)}</select></label>
              <label>Service<input name="issue" maxLength={120} required /></label>
              <label>Location<input name="location" maxLength={180} required /></label>
              <label>Priority<select name="priority"><option>Routine</option><option>High</option><option>Urgent</option></select></label>
              <label>Preferred date and time<input name="scheduled_for" type="datetime-local" min={getLocalDateTimeMin()} required /></label>
              <label>Details<input name="description" maxLength={2000} /></label>
            </div>
            <button className="primary-btn" disabled={busy}>{busy ? 'Booking…' : 'Book service'}</button>
          </form>
        )}
        {data.jobs.length > 0 && <div className="table-scroll"><table><thead><tr><th>Job</th><th>Service</th><th>Location</th><th>Scheduled</th><th>Status</th></tr></thead><tbody>{data.jobs.map((job) => <tr key={job.job_id}><td>{job.job_id}</td><td>{job.issue}</td><td>{job.location}</td><td>{new Date(job.scheduled_for).toLocaleString()}</td><td><Badge>{job.status}</Badge></td></tr>)}</tbody></table></div>}
      </section>

      {unratedJobs.length > 0 && (
        <section className="surface-card dashboard-panel">
          <div className="panel-heading"><div><p className="eyebrow">Feedback</p><h2>Rate completed service</h2></div></div>
          <div className="card-grid">{unratedJobs.map((job) => <RateJobForm key={job.job_id} job={job} onSubmit={(rating, comment) => runAction(async () => {
            const { error } = await requireSupabase().rpc('submit_job_rating', { p_job_id: job.job_id, p_rating: rating, p_comment: comment })
            if (error) throw error
          }, 'Thank you for rating the service.')} />)}</div>
        </section>
      )}
    </>
  )
}

function RateJobForm({ job, onSubmit }: { job: Job; onSubmit: (rating: number, comment: string) => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    const form = new FormData(event.currentTarget)
    await onSubmit(Number(form.get('rating')), String(form.get('comment') ?? ''))
    setBusy(false)
  }
  return <form className="surface-card form-stack" onSubmit={submit}><h3>{job.issue}</h3><p className="muted">Job {job.job_id}</p><label>Rating<select name="rating"><option value="5">5 — Excellent</option><option value="4">4 — Good</option><option value="3">3 — Okay</option><option value="2">2 — Poor</option><option value="1">1 — Very poor</option></select></label><label>Comment<textarea name="comment" maxLength={1000} rows={2} /></label><button className="action-btn" disabled={busy}>{busy ? 'Sending…' : 'Submit rating'}</button></form>
}

function WiremanDashboard({
  profile,
  data,
  runAction,
  reload,
}: {
  profile: Profile
  data: DashboardData
  runAction: (action: () => Promise<void>, message: string) => Promise<void>
  reload: () => Promise<void>
}) {
  const assigned = data.jobs.filter((job) => job.status === 'Assigned')
  const accepted = data.jobs.filter((job) => job.status === 'Accepted')
  const completed = data.jobs.filter((job) => job.status === 'Completed')
  const [scheduleReference] = useState(() => Date.now())
  const weekSchedule = useMemo(() => {
    const weekStart = new Date(scheduleReference)
    weekStart.setHours(0, 0, 0, 0)
    weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7))
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(weekStart)
      date.setDate(weekStart.getDate() + index)
      return {
        date,
        jobs: data.jobs.filter((job) => new Date(job.scheduled_for).toDateString() === date.toDateString()),
      }
    })
  }, [data.jobs, scheduleReference])
  return (
    <>
      <div className="dashboard-heading"><div><p className="eyebrow">Field services</p><h1>Welcome, {profile.owner_name}</h1><p className="muted">Manage assigned jobs, callback requests, and service rates.</p></div></div>
      <div className="metrics-grid"><Metric label="Assigned" value={assigned.length} /><Metric label="In progress" value={accepted.length} /><Metric label="Completed" value={completed.length} /><Metric label="Callbacks" value={data.inquiries.filter((item) => item.status === 'Open').length} /></div>
      <section className="surface-card dashboard-panel" id="wireman-job-board">
        <div className="panel-heading"><div><p className="eyebrow">Job board</p><h2>Assigned jobs by status</h2></div><span className="muted">Update work as you progress</span></div>
        <div className="kanban-board">
          {[
            { status: 'Assigned', jobs: assigned, dot: 'assigned' },
            { status: 'Accepted', jobs: accepted, dot: 'accepted' },
            { status: 'Completed', jobs: completed, dot: 'completed' },
          ].map((column) => <div className="kanban-column" key={column.status} aria-label={`${column.status} jobs`}>
            <div className="kanban-column-header"><h3><span className={`kanban-dot ${column.dot}`} />{column.status}<span className="kanban-count">{column.jobs.length}</span></h3></div>
            {column.jobs.length === 0 ? <p className="empty-state kanban-empty">No {column.status.toLowerCase()} jobs</p> : column.jobs.map((job) => <article className={`kanban-card priority-${job.priority.toLowerCase()}`} key={job.job_id}>
              <div className="kanban-card-header"><strong>{job.issue}</strong><Badge>{job.priority}</Badge></div>
              <div className="kanban-card-meta"><span>{job.location}</span><span>{new Date(job.scheduled_for).toLocaleString()}</span></div>
              {job.description && <p>{job.description}</p>}
              {job.status === 'Completed' && job.customer_rating != null && <div className="kanban-customer-rating">
                <strong>Customer rating: {job.customer_rating}/5</strong>
                {job.customer_rating_comment && <p>{job.customer_rating_comment}</p>}
              </div>}
              {job.status !== 'Completed' && <div className="kanban-card-actions"><button className="action-btn" type="button" onClick={() => void runAction(async () => {
                const { error } = await requireSupabase().rpc('update_job_status', {
                  p_job_id: job.job_id,
                  p_status: job.status === 'Assigned' ? 'Accepted' : 'Completed',
                })
                if (error) throw error
              }, job.status === 'Assigned' ? 'Job accepted.' : 'Job marked complete.')}>{job.status === 'Assigned' ? 'Accept job' : 'Mark completed'}</button></div>}
            </article>)}
          </div>)}
        </div>
      </section>
      {data.jobs.length > 0 && <section className="surface-card dashboard-panel" id="wireman-schedule">
        <div className="panel-heading"><div><p className="eyebrow">Schedule</p><h2>Weekly schedule</h2></div><span className="muted">Upcoming jobs by day</span></div>
        <div className="week-schedule-grid">
          {weekSchedule.map(({ date, jobs }) => <div className="week-schedule-day" key={date.toISOString()}>
            <strong>{date.toLocaleDateString('en-UG', { weekday: 'short' })}</strong>
            <small>{date.toLocaleDateString('en-UG', { day: 'numeric', month: 'short' })}</small>
            {jobs.length === 0 ? <span className="muted">No jobs</span> : jobs.map((job) => <article className="week-schedule-job" key={job.job_id}>
              <strong>{job.issue}</strong><span>{new Date(job.scheduled_for).toLocaleTimeString('en-UG', { hour: 'numeric', minute: '2-digit' })}</span><small>{job.status} · {job.location}</small>
            </article>)}
          </div>)}
        </div>
      </section>}
      <section className="surface-card dashboard-panel" id="wireman-inquiries">
        <div className="panel-heading"><div><p className="eyebrow">Customer support</p><h2>Callback requests</h2></div></div>
        {data.inquiries.length === 0 ? <Empty>No callback requests right now.</Empty> : <div className="card-grid">{data.inquiries.map((inquiry) => <InquiryCard key={inquiry.inquiry_id} inquiry={inquiry} runAction={runAction} reload={reload} />)}</div>}
      </section>
      <WiremanRates rates={data.rates} profile={profile} runAction={runAction} />
    </>
  )
}

function InquiryCard({
  inquiry,
  runAction,
  reload,
}: {
  inquiry: Inquiry
  runAction: (action: () => Promise<void>, message: string) => Promise<void>
  reload: () => Promise<void>
}) {
  return (
    <article className="surface-card inquiry-card">
      <div className="panel-heading"><h3>{inquiry.topic}</h3><Badge>{inquiry.status}</Badge></div>
      <p>{inquiry.message}</p><p className="muted">Callback: {inquiry.callback_phone || 'Not provided'}</p>
      {inquiry.status === 'Open' && <button className="action-btn" type="button" onClick={() => void runAction(async () => { const { error } = await requireSupabase().rpc('accept_wireman_inquiry', { p_inquiry_id: inquiry.inquiry_id }); if (error) throw error }, 'Callback accepted.')}>Accept request</button>}
      {inquiry.status === 'Accepted' && <button className="action-btn" type="button" onClick={() => void runAction(async () => { const { error } = await requireSupabase().rpc('complete_wireman_inquiry', { p_inquiry_id: inquiry.inquiry_id }); if (error) throw error }, 'Callback marked as contacted.')}>Mark contacted</button>}
      {inquiry.status !== 'Open' && <InquiryChatThread inquiryId={inquiry.inquiry_id} />}
      <button className="text-button" type="button" onClick={() => void reload()}>Refresh request</button>
    </article>
  )
}

function InquiryChatThread({ inquiryId }: { inquiryId: number }) {
  const { session } = useAuth()
  const [messages, setMessages] = useState<{ message_id: number; sender_user_id: string; message: string; created_at: string }[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const loadMessages = useCallback(async () => {
    try {
      const client = requireSupabase()
      const { data, error: loadError } = await client
        .from('wireman_inquiry_messages')
        .select('message_id,sender_user_id,message,created_at')
        .eq('inquiry_id', inquiryId)
        .order('message_id')
      if (loadError) throw loadError
      setError('')
      setMessages(data ?? [])
      const { error: readError } = await client.rpc('mark_inquiry_messages_read', {
        p_inquiry_id: inquiryId,
      })
      if (readError) throw readError
    } catch (reason) {
      setError(getErrorMessage(reason))
    }
  }, [inquiryId])

  useEffect(() => {
    void Promise.resolve().then(loadMessages)
  }, [loadMessages])

  useEffect(() => {
    const client = requireSupabase()
    const channel = client.channel(`inquiry-${inquiryId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'wireman_inquiry_messages',
        filter: `inquiry_id=eq.${inquiryId}`,
      }, () => void loadMessages())
      .subscribe()
    return () => { void client.removeChannel(channel) }
  }, [inquiryId, loadMessages])

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    try {
      const { error: sendError } = await requireSupabase().rpc('send_inquiry_message', {
        p_inquiry_id: inquiryId,
        p_message: String(form.get('message')).trim(),
      })
      if (sendError) throw sendError
      formElement.reset()
      await loadMessages()
    } catch (reason) {
      setError(getErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="chat-log" aria-live="polite">
        {messages.map((item) => <p className="chat-message" key={item.message_id}>
          <strong>{item.sender_user_id === session?.user.id ? 'You' : 'Other participant'}</strong>
          {item.message}<small>{new Date(item.created_at).toLocaleString()}</small>
        </p>)}
      </div>
      {error && <StatusMessage tone="error">{error}</StatusMessage>}
      <form className="form-stack chat-form" onSubmit={sendMessage}>
        <label>Send a message<textarea name="message" rows={2} maxLength={2000} required /></label>
        <button className="action-btn" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</button>
      </form>
    </>
  )
}

function WiremanRates({
  rates,
  profile,
  runAction,
}: {
  rates: ServiceRate[]
  profile: Profile
  runAction: (action: () => Promise<void>, message: string) => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  async function saveRate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    await runAction(async () => {
      const { error } = await requireSupabase().from('wireman_service_rates').upsert({
        wireman_id: profile.id,
        service_type: String(form.get('service_type')).trim(),
        rate_ugx: Number(form.get('rate_ugx')),
      }, { onConflict: 'wireman_id,service_type' })
      if (error) throw error
      formElement.reset()
    }, 'Service rate saved.')
    setBusy(false)
  }
  return   <section className="surface-card dashboard-panel"><div className="panel-heading"><div><p className="eyebrow">Pricing</p><h2>Your service rates</h2></div></div>
    {rates.length > 0 && <ul className="rate-list">{rates.map((rate) => <li key={rate.rate_id}><span>{rate.service_type}</span><strong>{formatUgx(rate.rate_ugx)}</strong></li>)}</ul>}
    <form className="form-grid rate-form" onSubmit={saveRate}><label>Service<input name="service_type" maxLength={80} required /></label><label>Indicative rate (UGX)<input name="rate_ugx" type="number" min="0" step="1" required /></label><button className="action-btn" disabled={busy}>{busy ? 'Saving…' : 'Add or update rate'}</button></form>
  </section>
}

function AdminDashboard({
  profile,
  data,
  runAction,
}: {
  profile: Profile
  data: DashboardData
  runAction: (action: () => Promise<void>, message: string) => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null)
  const unpaid = data.bills.filter((bill) => bill.status === 'Unpaid')
  const activeCustomers = data.customers.filter((customer) => customer.account_status === 'Active')
  const activeWiremen = data.wiremen.filter((wireman) => wireman.account_status === 'Active')
  const selectedCustomer = data.customers.find((customer) => customer.id === selectedCustomerId)
  const customerBills = selectedCustomer
    ? data.bills.filter((bill) => bill.customer_id === selectedCustomer.id)
    : []
  const customerComplaints = selectedCustomer
    ? data.complaints.filter((complaint) => complaint.customer_id === selectedCustomer.id)
    : []
  const customerJobs = selectedCustomer
    ? data.jobs.filter((job) => job.customer_id === selectedCustomer.id)
    : []

  async function createBill(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    await runAction(async () => {
      const { error } = await requireSupabase().rpc('create_bill', {
        p_customer_id: String(form.get('customer_id')),
        p_billing_period: String(form.get('billing_period')).trim(),
        p_units_consumed: Number(form.get('units_consumed')),
        p_amount_due: Number(form.get('amount_due')),
        p_due_date: String(form.get('due_date')),
      })
      if (error) throw error
      formElement.reset()
    }, 'Bill created.')
    setBusy(false)
  }

  async function createJob(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    await runAction(async () => {
      const { error } = await requireSupabase().rpc('create_job', {
        p_customer_id: String(form.get('customer_id')),
        p_wireman_id: String(form.get('wireman_id')),
        p_issue: String(form.get('issue')).trim(),
        p_location: String(form.get('location')).trim(),
        p_priority: String(form.get('priority')),
        p_scheduled_for: new Date(String(form.get('scheduled_for'))).toISOString(),
        p_description: String(form.get('description')).trim(),
      })
      if (error) throw error
      formElement.reset()
    }, 'Job assigned.')
    setBusy(false)
  }

  async function updateComplaint(form: FormData) {
    await runAction(async () => {
      const { error } = await requireSupabase().rpc('update_complaint_status', {
        p_complaint_id: String(form.get('complaint_id')),
        p_status: String(form.get('status')),
        p_admin_note: String(form.get('admin_note') ?? ''),
      })
      if (error) throw error
    }, 'Complaint updated.')
  }

  async function updateAccountStatus(userId: string, status: 'Active' | 'Suspended') {
    await runAction(async () => {
      const { error } = await requireSupabase().rpc('admin_set_account_status', {
        p_user_id: userId,
        p_status: status,
      })
      if (error) throw error
    }, 'Account status updated.')
  }

  async function inviteStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    await runAction(async () => {
      const { error } = await requireSupabase().functions.invoke('invite-staff', {
        body: {
          role: String(form.get('role')),
          email: String(form.get('email')).trim().toLowerCase(),
          owner_name: String(form.get('owner_name')).trim(),
          phone: String(form.get('phone')).trim(),
          meter_number: String(form.get('meter_number')).trim(),
          business_name: String(form.get('business_name')).trim() || 'VoltGrid Staff',
        },
      })
      if (error) throw error
      formElement.reset()
    }, 'Staff invitation sent.')
    setBusy(false)
  }

  async function resendStaffInvitation(userId: string) {
    await runAction(async () => {
      const { error } = await requireSupabase().functions.invoke('resend-staff-invitation', {
        body: { staff_user_id: userId },
      })
      if (error) throw error
    }, 'Staff setup email resent.')
  }

  return (
    <>
      <div className="dashboard-heading"><div><p className="eyebrow">Operations</p><h1>Administrator dashboard</h1><p className="muted">Manage customers, billing, service requests, field jobs, and staff.</p></div></div>
      <div className="metrics-grid"><Metric label="Customers" value={data.customers.length} /><Metric label="Unpaid bills" value={unpaid.length} /><Metric label="Open complaints" value={data.complaints.filter((item) => item.status !== 'Resolved').length} /><Metric label="Field jobs" value={data.jobs.length} /></div>

      <div className="dashboard-grid">
        <section className="surface-card dashboard-panel"><div className="panel-heading"><div><p className="eyebrow">Billing</p><h2>Create a bill</h2></div></div>
          {activeCustomers.length === 0 ? <Empty>No active customers are available.</Empty> : <form className="form-stack" onSubmit={createBill}><label>Customer<select name="customer_id" required>{activeCustomers.map((customer) => <option value={customer.id} key={customer.id}>{customer.business_name} · {customer.owner_name}</option>)}</select></label><div className="form-grid"><label>Billing period<input name="billing_period" maxLength={30} placeholder="June 2026" required /></label><label>Units (kWh)<input name="units_consumed" type="number" min="0" step="0.01" required /></label><label>Amount (UGX)<input name="amount_due" type="number" min="0" step="1" required /></label><label>Due date<input name="due_date" type="date" required /></label></div><button className="primary-btn" disabled={busy}>{busy ? 'Creating…' : 'Create bill'}</button></form>}
        </section>

        <section className="surface-card dashboard-panel"><div className="panel-heading"><div><p className="eyebrow">Field services</p><h2>Assign a job</h2></div></div>
          {activeCustomers.length === 0 || activeWiremen.length === 0 ? <Empty>An active customer and wireman are required.</Empty> : <form className="form-stack" onSubmit={createJob}><div className="form-grid"><label>Customer<select name="customer_id">{activeCustomers.map((item) => <option value={item.id} key={item.id}>{item.business_name}</option>)}</select></label><label>Wireman<select name="wireman_id">{activeWiremen.map((item) => <option value={item.id} key={item.id}>{item.owner_name}</option>)}</select></label><label>Issue<input name="issue" maxLength={120} required /></label><label>Location<input name="location" maxLength={180} required /></label><label>Priority<select name="priority"><option>Routine</option><option>High</option><option>Urgent</option></select></label><label>Schedule<input name="scheduled_for" type="datetime-local" required /></label><label className="full-width">Description<textarea name="description" rows={2} /></label></div><button className="primary-btn" disabled={busy}>{busy ? 'Assigning…' : 'Assign job'}</button></form>}
        </section>
      </div>

      <section className="surface-card dashboard-panel" id="admin-complaints"><div className="panel-heading"><div><p className="eyebrow">Customer care</p><h2>Complaints</h2></div></div>
        {data.complaints.length === 0 ? <Empty>No complaints have been reported.</Empty> : <div className="table-scroll"><table><thead><tr><th>Request</th><th>Issue</th><th>Location</th><th>Status</th><th>Update</th></tr></thead><tbody>{data.complaints.map((complaint) => <tr key={complaint.complaint_id}><td>{complaint.complaint_id}</td><td>{complaint.issue_category}<small className="table-note">{complaint.description}</small></td><td>{complaint.location}</td><td><Badge>{complaint.status}</Badge></td><td><form className="inline-edit" action={(form) => void updateComplaint(form)}><input type="hidden" name="complaint_id" value={complaint.complaint_id} /><select name="status" defaultValue={complaint.status}><option>Pending</option><option>In Progress</option><option>Resolved</option></select><input name="admin_note" maxLength={1000} defaultValue={complaint.admin_note ?? ''} placeholder="Admin note" /><button className="action-btn" type="submit">Save</button></form></td></tr>)}</tbody></table></div>}
      </section>

      <section className="surface-card dashboard-panel" id="admin-staff"><div className="panel-heading"><div><p className="eyebrow">Staff</p><h2>Invite a wireman or administrator</h2></div></div>
        <form className="form-stack" onSubmit={inviteStaff}><div className="form-grid"><label>Role<select name="role"><option value="wireman">Wireman</option><option value="admin">Administrator</option></select></label><label>Full name<input name="owner_name" maxLength={100} required /></label><label>Email<input name="email" type="email" maxLength={190} required /></label><label>Phone<input name="phone" maxLength={25} /></label><label>Meter / staff number<input name="meter_number" maxLength={30} required /></label><label>Business / organization name<input name="business_name" maxLength={120} defaultValue="VoltGrid Staff" /></label></div><p className="field-hint">Requires the deployed Supabase <code>invite-staff</code> and <code>resend-staff-invitation</code> Edge Functions.</p><button className="primary-btn" disabled={busy}>{busy ? 'Sending…' : 'Send staff invitation'}</button></form>
      </section>

      <section className="surface-card dashboard-panel" id="admin-customers"><div className="panel-heading"><div><p className="eyebrow">Account management</p><h2>People</h2></div></div>
        <div className="table-scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Meter / staff number</th><th>Role</th><th>Status</th><th>Last active</th><th>Onboarding</th><th>Created</th><th>Action</th></tr></thead><tbody>{[...data.customers, ...data.wiremen, ...data.admins].map((person) => {
          const lastActive = data.loginActivity.find((activity) => activity.actor_user_id === person.id)
          const onboarding = person.account_status === 'Pending'
            ? 'Setup invitation pending'
            : person.must_change_password ? 'Password change required' : 'Complete'
          return <tr key={person.id}><td>{person.owner_name}</td><td>{person.email}</td><td>{person.phone || '—'}</td><td>{person.meter_number || '—'}</td><td>{person.role}</td><td><Badge>{person.account_status}</Badge></td><td>{lastActive ? new Date(lastActive.created_at).toLocaleString() : 'Not yet tracked'}</td><td>{onboarding}</td><td>{new Date(person.created_at).toLocaleDateString()}</td><td><div className="button-row">{person.role === 'customer' && <button className="action-btn" type="button" aria-expanded={selectedCustomerId === person.id} onClick={() => setSelectedCustomerId(selectedCustomerId === person.id ? null : person.id)}>{selectedCustomerId === person.id ? 'Hide details' : 'View details'}</button>}{person.role !== 'customer' && person.account_status === 'Pending' && <button className="secondary-btn" type="button" onClick={() => void resendStaffInvitation(person.id)}>Resend setup email</button>}{person.id !== profile.id && person.account_status !== 'Pending' && <button className="secondary-btn" type="button" onClick={() => void updateAccountStatus(person.id, person.account_status === 'Active' ? 'Suspended' : 'Active')}>{person.account_status === 'Active' ? 'Suspend' : 'Activate'}</button>}</div></td></tr>
        })}</tbody></table></div>
      </section>

      {selectedCustomer && (
        <section className="surface-card dashboard-panel" aria-live="polite">
          <div className="panel-heading"><div><p className="eyebrow">Customer account</p><h2>{selectedCustomer.business_name}</h2></div><Badge>{selectedCustomer.account_status}</Badge></div>
          <p>{selectedCustomer.owner_name} · {selectedCustomer.email} · {selectedCustomer.phone || 'No phone number'}</p>
          <p className="muted">{selectedCustomer.business_type} · Meter {selectedCustomer.meter_number || 'not set'}</p>
          <div className="metrics-grid">
            <article className="metric-card"><span>Outstanding balance</span><strong>{formatUgx(customerBills.filter((bill) => bill.status === 'Unpaid').reduce((sum, bill) => sum + Number(bill.amount_due), 0))}</strong></article>
            <Metric label="Open complaints" value={customerComplaints.filter((item) => item.status !== 'Resolved').length} />
            <Metric label="Field jobs" value={customerJobs.length} />
          </div>
          <h3>Recent bills</h3>
          {customerBills.length === 0 ? <Empty>No bills on this account.</Empty> : <div className="table-scroll"><table><thead><tr><th>Period</th><th>Amount</th><th>Due</th><th>Status</th></tr></thead><tbody>{customerBills.map((bill) => <tr key={bill.bill_id}><td>{bill.billing_period}</td><td>{formatUgx(bill.amount_due)}</td><td>{bill.due_date}</td><td><Badge>{bill.status}</Badge></td></tr>)}</tbody></table></div>}
          <h3>Service requests</h3>
          {customerComplaints.length === 0 ? <Empty>No service requests on this account.</Empty> : <div className="table-scroll"><table><thead><tr><th>Request</th><th>Issue</th><th>Status</th><th>Reported</th></tr></thead><tbody>{customerComplaints.map((complaint) => <tr key={complaint.complaint_id}><td>{complaint.complaint_id}</td><td>{complaint.issue_category}</td><td><Badge>{complaint.status}</Badge></td><td>{new Date(complaint.date_reported).toLocaleDateString()}</td></tr>)}</tbody></table></div>}
          <h3>Booked jobs</h3>
          {customerJobs.length === 0 ? <Empty>No field jobs on this account.</Empty> : <div className="table-scroll"><table><thead><tr><th>Job</th><th>Service</th><th>Location</th><th>Scheduled</th><th>Status</th></tr></thead><tbody>{customerJobs.map((job) => <tr key={job.job_id}><td>{job.job_id}</td><td>{job.issue}</td><td>{job.location}</td><td>{new Date(job.scheduled_for).toLocaleString()}</td><td><Badge>{job.status}</Badge></td></tr>)}</tbody></table></div>}
        </section>
      )}

      <section className="surface-card dashboard-panel" id="admin-workload">
        <div className="panel-heading"><div><p className="eyebrow">Field services</p><h2>Wireman workload</h2></div></div>
        {data.wiremen.length === 0 ? <Empty>No wiremen are available.</Empty> : (
          <div className="workload-grid">{data.wiremen.map((wireman) => {
            const jobs = data.jobs.filter((job) => job.wireman_id === wireman.id)
            const assignedCount = jobs.filter((job) => job.status === 'Assigned').length
            const acceptedCount = jobs.filter((job) => job.status === 'Accepted').length
            const completedCount = jobs.filter((job) => job.status === 'Completed').length
            const total = jobs.length
            const activePercent = total === 0 ? 0 : Math.round(((assignedCount + acceptedCount) / total) * 100)
            const barClass = activePercent > 80 ? 'danger' : activePercent > 50 ? 'warning' : ''
            return <article className="workload-card" key={wireman.id}>
              <h3>{wireman.owner_name}</h3>
              <progress className={`workload-bar-fill ${barClass}`} value={activePercent} max="100" aria-label={`${wireman.owner_name} active workload`}>{activePercent}%</progress>
              <div className="workload-stats"><span>Assigned: {assignedCount}</span><span>Active: {acceptedCount}</span><span>Done: {completedCount}</span></div>
              <small>Total: {total} jobs</small>
            </article>
          })}</div>
        )}
      </section>

      <section className="surface-card dashboard-panel"><div className="panel-heading"><div><p className="eyebrow">Security history</p><h2>Recent audit events</h2></div></div>
        {data.audit.length === 0 ? <Empty>No audit events recorded.</Empty> : <div className="table-scroll"><table><thead><tr><th>Time</th><th>Action</th><th>Entity</th><th>Record</th></tr></thead><tbody>{data.audit.map((event) => <tr key={event.audit_id}><td>{new Date(event.created_at).toLocaleString()}</td><td>{event.action}</td><td>{event.entity_type}</td><td>{event.entity_id ?? '—'}</td></tr>)}</tbody></table></div>}
      </section>
    </>
  )
}

function Metric({ label, value }: { label: string; value: number }) {
  return <article className="metric-card"><span>{label}</span><strong>{value}</strong></article>
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="empty-state">{children}</p>
}

function Badge({ children }: { children: ReactNode }) {
  return <span className="badge">{children}</span>
}
