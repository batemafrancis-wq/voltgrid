import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const frontendUrl = Deno.env.get('FRONTEND_URL') ?? ''
const corsHeaders = {
  'Access-Control-Allow-Origin': frontendUrl,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
}

function respond(status: number, message: string) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: corsHeaders,
  })
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return respond(405, 'Method not allowed.')

  const authorization = request.headers.get('Authorization')
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!authorization || !supabaseUrl || !anonKey || !serviceRoleKey || !frontendUrl) {
    return respond(500, 'Staff invitations are not configured on the server.')
  }

  let payload: Record<string, unknown>
  try {
    payload = await request.json()
  } catch {
    return respond(400, 'Invalid JSON body.')
  }

  const staffUserId = typeof payload.staff_user_id === 'string' ? payload.staff_user_id : ''
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(staffUserId)) {
    return respond(400, 'Provide a valid staff account.')
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data: userData, error: userError } = await userClient.auth.getUser()
  if (userError || !userData.user) return respond(401, 'Sign in to resend a staff invitation.')

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data: actor, error: actorError } = await adminClient
    .from('profiles')
    .select('role,account_status')
    .eq('id', userData.user.id)
    .maybeSingle()
  if (actorError) {
    console.error('Staff invitation admin lookup failed:', actorError.message)
    return respond(500, 'Could not verify administrator access.')
  }
  if (!actor || actor.role !== 'admin' || actor.account_status !== 'Active') {
    return respond(403, 'Administrator access required.')
  }

  const { data: staff, error: staffError } = await adminClient
    .from('profiles')
    .select('email,role,account_status')
    .eq('id', staffUserId)
    .maybeSingle()
  if (staffError) {
    console.error('Pending staff lookup failed:', staffError.message)
    return respond(500, 'Could not verify the staff account.')
  }
  if (!staff || !['admin', 'wireman'].includes(staff.role) || staff.account_status !== 'Pending') {
    return respond(404, 'No pending staff invitation was found.')
  }

  const emailClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { error: resendError } = await emailClient.auth.resend({
    type: 'signup',
    email: staff.email,
    options: { emailRedirectTo: `${frontendUrl.replace(/\/$/, '')}/set-password` },
  })
  if (resendError) return respond(400, resendError.message)

  return new Response(JSON.stringify({ invitation_resent: true }), {
    status: 200,
    headers: corsHeaders,
  })
})
