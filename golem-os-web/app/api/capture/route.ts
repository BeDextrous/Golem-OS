import Anthropic from '@anthropic-ai/sdk'
import { NextRequest } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import {
  PROPOSE_TOOL,
  buildSystemPrompt,
  captureRequestSchema,
  sanitizeActions,
  type CaptureTaskRef,
} from '@/lib/capture'

/**
 * Voice capture: turns a transcript into proposed task actions.
 * Read-only: it never writes. The client confirms and saves via the CRUD actions.
 */

const client = new Anthropic()

const MODEL = process.env.CAPTURE_MODEL ?? 'claude-sonnet-5-5'
const MAX_TASKS_IN_CONTEXT = 300
const RATE_LIMIT = 20
const RATE_WINDOW_MS = 60_000

const hits = new Map<string, number[]>()
function rateLimited(userId: string) {
  const now = Date.now()
  const recent = (hits.get(userId) ?? []).filter(t => now - t < RATE_WINDOW_MS)
  recent.push(now)
  hits.set(userId, recent)
  return recent.length > RATE_LIMIT
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return json({ error: 'Not authenticated' }, 401)

  if (!process.env.ANTHROPIC_API_KEY) return json({ error: 'ANTHROPIC_API_KEY not configured' }, 500)
  if (rateLimited(user.id)) return json({ error: 'Too many requests, slow down a bit' }, 429)

  let body: unknown
  try { body = await req.json() } catch { return json({ error: 'Invalid request body' }, 400) }
  const parsed = captureRequestSchema.safeParse(body)
  if (!parsed.success) return json({ error: parsed.error.issues[0]?.message ?? 'Invalid request body' }, 400)
  const { transcript, pillar, today } = parsed.data

  // Open tasks the model may refer to by id. RLS scopes this to the user; the eq is belt and braces.
  const { data: rows, error } = await supabase
    .from('tasks')
    .select('id, name, status, due_date, pillar')
    .eq('user_id', user.id)
    .is('archived_at', null)
    .neq('status', 'Done')
    .order('updated_at', { ascending: false })
    .limit(MAX_TASKS_IN_CONTEXT)
  if (error) return json({ error: error.message }, 500)
  const tasks: CaptureTaskRef[] = rows ?? []

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 2048,
      system: buildSystemPrompt(today, pillar, tasks),
      tools: [PROPOSE_TOOL],
      tool_choice: { type: 'tool', name: PROPOSE_TOOL.name },
      messages: [{ role: 'user', content: transcript }],
    })
    const call = response.content.find(b => b.type === 'tool_use')
    const actions = sanitizeActions(call?.type === 'tool_use' ? call.input : null, tasks, pillar ?? 'life')
    return json({ actions })
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Could not interpret that' }, 502)
  }
}
