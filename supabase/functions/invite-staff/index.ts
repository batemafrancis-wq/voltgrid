import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': Deno.env.get('FRONTEND_URL') ?? '',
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
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  if (request.method !== 'POST') return respond(405, 'Method not allowed.')

  const authorization = request.headers.get('Authorization')
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const frontendUrl = Deno.env.get('FRONTEND_URL')
  if (!authorization || !supabaseUrl || !anonKey || !serviceRoleKey || !frontendUrl) {
    return respond(500, 'Staff invitations are not configured on the server.')
  }

  let payload: Record<string, unknown>
  try {
    payload = await request.json()
  } catch {
    return respond(400, 'Invalid JSON body.')
  }

  const role = payload.role
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : ''
  const ownerName = typeof payload.owner_name === 'string' ? payload.owner_name.trim() : ''
  const phone = typeof payload.phone === 'string' ? payload.phone.trim() : ''
  const meterNumber = typeof payload.meter_number === 'string' ? payload.meter_number.trim() : ''
  const businessName = typeof payload.business_name === 'string'
    ? payload.business_name.trim()
    : 'VoltGrid Staff'

  if (
    (role !== 'wireman' && role !== 'admin')
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || ownerName.length < 1
    || ownerName.length > 100
    || meterNumber.length < 1
    || meterNumber.length > 30
    || phone.length > 25
    || businessName.length > 120
  ) {
    return respond(400, 'Provide a valid staff role, name, email, and staff or meter number.')
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data: userData, error: userError } = await userClient.auth.getUser()
  if (userError || !userData.user) return respond(401, 'Sign in to invite staff.')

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

  const { data: invitation, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(
    email,
    {
      data: {
        owner_name: ownerName,
        business_name: businessName || 'VoltGrid Staff',
        business_type: 'Other',
        meter_number: meterNumber,
        phone,
      },
      redirectTo: `${frontendUrl.replace(/\/$/, '')}/set-password`,
    },
  )
  if (inviteError) return respond(400, inviteError.message)
  if (!invitation.user) {
    console.error('Supabase returned no user after issuing a staff invitation.')
    return respond(500, 'The invitation was not completed.')
  }

  const { error: profileError } = await adminClient
    .from('profiles')
    .update({
      role,
      account_status: 'Pending',
      must_change_password: true,
    })
    .eq('id', invitation.user.id)
  if (profileError) {
    console.error('Invited staff profile update failed:', profileError.message)
    return respond(500, 'Invitation sent, but staff access could not be activated. Contact an administrator.')
  }

  return new Response(JSON.stringify({ invited: true }), {
    status: 200,
    headers: corsHeaders,
  })
})
