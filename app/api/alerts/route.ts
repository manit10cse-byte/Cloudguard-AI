import { createClient } from '@/lib/supabase/server'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

// GET /api/alerts — fetch user's saved alerts
export async function GET() {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    return jsonResponse({ error: 'Unauthorized' }, 401)
  }

  const { data, error } = await supabase
    .from('saved_alerts')
    .select('*')
    .eq('user_id', user.id)
    .order('saved_at', { ascending: false })

  if (error) {
    return jsonResponse({ error: error.message }, 500)
  }

  return jsonResponse({ alerts: data })
}

// POST /api/alerts — save a new alert
export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    return jsonResponse({ error: 'Unauthorized' }, 401)
  }

  const body = await request.json()

  const { data, error } = await supabase
    .from('saved_alerts')
    .insert({
      user_id:      user.id,
      alert_type:   body.alert_type   ?? 'custom',
      title:        body.title,
      location:     body.location,
      latitude:     body.latitude,
      longitude:    body.longitude,
      severity:     body.severity     ?? 'MODERATE',
      risk_score:   body.risk_score,
      description:  body.description,
      weather_data: body.weather_data,
      source:       body.source       ?? 'AI_ESTIMATE',
    })
    .select()
    .single()

  if (error) {
    return jsonResponse({ error: error.message }, 500)
  }

  return jsonResponse({ alert: data }, 201)
}

// DELETE /api/alerts?id=... — delete an alert
export async function DELETE(request: Request) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    return jsonResponse({ error: 'Unauthorized' }, 401)
  }

  const id = new URL(request.url).searchParams.get('id')
  if (!id) {
    return jsonResponse({ error: 'Missing id parameter' }, 400)
  }

  const { error } = await supabase
    .from('saved_alerts')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id) // RLS double-check

  if (error) {
    return jsonResponse({ error: error.message }, 500)
  }

  return jsonResponse({ success: true })
}
