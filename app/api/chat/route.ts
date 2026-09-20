import { google } from '@ai-sdk/google'
import { streamText } from 'ai'
import { createClient } from '@/lib/supabase/server'
import { NextRequest } from 'next/server'

// Allow streaming responses up to 60 seconds
export const maxDuration = 60

const SYSTEM_PROMPT = `You are CloudGuard AI Advisor — an intelligent assistant for government disaster management officials in India, specializing in cloudburst and flood risk assessment for Himachal Pradesh and surrounding regions.

Your expertise includes:
- Cloudburst risk factors (orographic rainfall, atmospheric instability, terrain effects)
- Flood preparedness and early warning systems
- IMD (India Meteorological Department) terminology and alert levels
- NDMA (National Disaster Management Authority) protocols
- Himachal Pradesh geography, high-risk zones, and historical disaster data
- Evacuation planning and resource deployment

Rules:
1. ALWAYS clarify that your outputs are AI estimates, NOT official IMD forecasts or government warnings
2. For emergencies, ALWAYS direct users to: NDMA Helpline 1078, IMD at mausam.imd.gov.in
3. Be precise with numbers, thresholds, and risk levels
4. Use structured responses with clear headings when appropriate
5. Acknowledge when you lack real-time data and recommend checking official sources

Respond helpfully, concisely, and in a professional tone appropriate for government disaster management officials.`

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    // Auth check
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const body = await request.json()
    const { messages, sessionId } = body as {
      messages: { role: 'user' | 'assistant'; content: string }[]
      sessionId?: string
    }

    if (!messages || messages.length === 0) {
      return new Response(JSON.stringify({ error: 'No messages provided' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Save the user's latest message to DB
    const lastUserMsg = messages[messages.length - 1]
    if (lastUserMsg.role === 'user' && sessionId) {
      await supabase.from('chat_messages').insert({
        session_id: sessionId,
        user_id: user.id,
        role: 'user',
        content: lastUserMsg.content,
      })
    }

    // Stream from Gemini
    const result = streamText({
      model: google('gemini-2.0-flash'),
      system: SYSTEM_PROMPT,
      messages,
      onFinish: async ({ text }) => {
        // Save assistant response to DB after streaming completes
        if (sessionId) {
          await supabase.from('chat_messages').insert({
            session_id: sessionId,
            user_id: user.id,
            role: 'assistant',
            content: text,
          })

          // Update session title from first message if it's still default
          if (messages.length === 1) {
            const title = lastUserMsg.content.slice(0, 60) + (lastUserMsg.content.length > 60 ? '...' : '')
            await supabase
              .from('chat_sessions')
              .update({ title })
              .eq('id', sessionId)
              .eq('user_id', user.id)
          }
        }
      },
    })

    return result.toTextStreamResponse()
  } catch (error) {
    console.error('Chat API error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
