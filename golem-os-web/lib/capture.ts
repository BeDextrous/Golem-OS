import { z } from 'zod'
import { taskSchema } from '@/lib/validation'
import { TASK_PRIORITIES, TASK_STATUSES } from '@/lib/task-constants'

/**
 * Voice capture: a spoken (or typed) note is sent to Claude, which proposes
 * actions against the user's tasks. Nothing is written until the user
 * confirms the proposals in the UI, which then saves them via the normal
 * CRUD server actions (so validation and RLS apply as usual).
 */

export const CAPTURE_PILLARS = ['life', 'dextrous', 'palette'] as const
export type CapturePillar = (typeof CAPTURE_PILLARS)[number]

export const MAX_TRANSCRIPT_CHARS = 4000

export type TaskChanges = {
  name?: string
  status?: string
  priority?: string
  due_date?: string | null
}

export type CaptureAction =
  | { kind: 'create_task'; name: string; pillar: CapturePillar; status: string; priority: string | null; due_date: string | null }
  | { kind: 'update_task'; task_id: number; task_name: string; changes: TaskChanges }
  | { kind: 'add_note'; task_id: number; task_name: string; pillar: CapturePillar; content: string }

/** A task the model may refer to by id. */
export type CaptureTaskRef = { id: number; name: string; status: string | null; due_date: string | null; pillar: string | null }

export const captureRequestSchema = z.strictObject({
  transcript: z.string().trim().min(1, 'Say something first').max(MAX_TRANSCRIPT_CHARS, 'That note is too long'),
  pillar: z.enum(CAPTURE_PILLARS).nullish(),
  today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
})

/** Tool the model must call. Kept loose here; every item is re-validated by sanitizeActions. */
export const PROPOSE_TOOL = {
  name: 'propose_actions',
  description: 'Propose the task changes the user asked for. Use an empty list if nothing actionable was said.',
  input_schema: {
    type: 'object' as const,
    properties: {
      actions: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            kind: { type: 'string', enum: ['create_task', 'update_task', 'add_note'] },
            name: { type: 'string', description: 'create_task: short imperative task name' },
            pillar: { type: 'string', enum: [...CAPTURE_PILLARS] },
            status: { type: 'string', enum: TASK_STATUSES },
            priority: { type: 'string', enum: TASK_PRIORITIES },
            due_date: { type: ['string', 'null'], description: 'YYYY-MM-DD; null clears a due date on update' },
            task_id: { type: 'integer', description: 'update_task / add_note: id of an existing task from the list' },
            new_name: { type: 'string', description: 'update_task: rename the task' },
            content: { type: 'string', description: 'add_note: the progress update, in the user\'s words, tidied' },
          },
          required: ['kind'],
        },
      },
    },
    required: ['actions'],
  },
}

export function buildSystemPrompt(today: string, pillar: CapturePillar | null | undefined, tasks: CaptureTaskRef[]) {
  const list = tasks.length
    ? tasks.map(t => `${t.id} | ${t.name} | ${t.status ?? 'To Do'} | due ${t.due_date ?? '-'} | ${t.pillar ?? '-'}`).join('\n')
    : '(no open tasks)'
  return `You turn a spoken note into task actions for Golem OS, a personal life operating system.
Today is ${today}. The user is currently in the "${pillar ?? 'none'}" area.

Areas (pillar): life = personal life, health, home, money; dextrous = Dextrous consulting business, clients, invoices; palette = Palette Media work.
Statuses: ${TASK_STATUSES.join(', ')}. Priorities: ${TASK_PRIORITIES.join(', ')}.

Rules:
- create_task for new things to do. Give a short imperative name. Pick the pillar from context, else use the current area, else life. Status defaults to "To Do".
- update_task when the user changes an existing task: done/finished -> status "Done", started/working on -> "Active", paused/blocked -> "On Hold", new due date, new priority, or rename (new_name). Only include fields that change.
- add_note when the user gives a progress update or detail about an existing task that is not just a field change. Content should be concise, in the user's voice.
- Match existing tasks by meaning, using the id from the list. If no task clearly matches, create a new task instead of guessing an id.
- Resolve relative dates ("Friday", "next week", "tomorrow") against today. "Next week" with no day means next Monday.
- Ignore filler and speech-recognition noise. Never invent tasks the user did not ask for.
- Always respond by calling propose_actions.

Open tasks (id | name | status | due | pillar):
${list}`
}

const pillarOf = (v: unknown, fallback: CapturePillar): CapturePillar =>
  (CAPTURE_PILLARS as readonly string[]).includes(v as string) ? (v as CapturePillar) : fallback

const changeSchema = taskSchema.pick({ name: true, status: true, priority: true, due_date: true }).partial()

/** Validate the model's raw tool input: drop anything malformed or pointing at a task we didn't offer. */
export function sanitizeActions(raw: unknown, tasks: CaptureTaskRef[], defaultPillar: CapturePillar): CaptureAction[] {
  const items = (raw as { actions?: unknown })?.actions
  if (!Array.isArray(items)) return []
  const byId = new Map(tasks.map(t => [t.id, t]))
  const out: CaptureAction[] = []

  for (const a of items.slice(0, 25)) {
    if (!a || typeof a !== 'object') continue
    const item = a as Record<string, unknown>

    if (item.kind === 'create_task') {
      const parsed = taskSchema.safeParse({
        name: item.name,
        status: item.status ?? 'To Do',
        priority: item.priority ?? null,
        due_date: item.due_date ?? null,
      })
      if (!parsed.success) continue
      out.push({
        kind: 'create_task',
        name: parsed.data.name,
        pillar: pillarOf(item.pillar, defaultPillar),
        status: parsed.data.status ?? 'To Do',
        priority: parsed.data.priority ?? null,
        due_date: parsed.data.due_date ?? null,
      })
      continue
    }

    const task = typeof item.task_id === 'number' ? byId.get(item.task_id) : undefined
    if (!task) continue

    if (item.kind === 'update_task') {
      const input: Record<string, unknown> = {}
      if (item.new_name !== undefined) input.name = item.new_name
      if (item.status !== undefined) input.status = item.status
      if (item.priority !== undefined) input.priority = item.priority
      if (item.due_date !== undefined) input.due_date = item.due_date
      const parsed = changeSchema.safeParse(input)
      if (!parsed.success) continue
      const changes: TaskChanges = {}
      if (parsed.data.name) changes.name = parsed.data.name
      if (parsed.data.status) changes.status = parsed.data.status
      if (parsed.data.priority) changes.priority = parsed.data.priority
      if ('due_date' in input) changes.due_date = parsed.data.due_date ?? null
      if (Object.keys(changes).length === 0) continue
      out.push({ kind: 'update_task', task_id: task.id, task_name: task.name, changes })
      continue
    }

    if (item.kind === 'add_note') {
      const content = typeof item.content === 'string' ? item.content.trim() : ''
      if (!content || content.length > 5000) continue
      out.push({
        kind: 'add_note',
        task_id: task.id,
        task_name: task.name,
        pillar: pillarOf(task.pillar, defaultPillar),
        content,
      })
    }
  }
  return out
}

/** Plain-language summary of an action, for the confirm list. */
export function describeAction(a: CaptureAction): string {
  if (a.kind === 'create_task') {
    const bits = [a.priority && `${a.priority} priority`, a.due_date && `due ${a.due_date}`].filter(Boolean)
    return `New task: ${a.name}${bits.length ? ` (${bits.join(', ')})` : ''}`
  }
  if (a.kind === 'add_note') return `Update on "${a.task_name}": ${a.content}`
  const c = a.changes
  const bits = [
    c.status && `mark ${c.status}`,
    c.priority && `${c.priority} priority`,
    c.due_date !== undefined && (c.due_date ? `due ${c.due_date}` : 'clear due date'),
    c.name && `rename to "${c.name}"`,
  ].filter(Boolean)
  return `"${a.task_name}": ${bits.join(', ')}`
}
