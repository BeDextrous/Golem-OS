import { z } from 'zod'

/**
 * Morning brief payload (morning_briefs.payload), version 2.
 *
 * Written once a day by the "GOLEMS Morning Brief" scheduled Claude task through the
 * Supabase connector. The parser is deliberately forgiving: an unknown area or priority
 * falls back instead of failing, so one bad field never blanks the whole brief.
 */

export const BRIEF_AREAS = ['dextrous', 'life', 'health', 'palette', 'pagemaster'] as const
export type BriefArea = (typeof BRIEF_AREAS)[number]

export const BRIEF_PRIORITIES = ['p1', 'p2', 'p3'] as const
export type BriefPriority = (typeof BRIEF_PRIORITIES)[number]

export const ITEM_STATUSES = ['needs_you', 'waiting', 'resolved', 'fyi'] as const
export type ItemStatus = (typeof ITEM_STATUSES)[number]

export const EVENT_KINDS = ['meeting', 'focus', 'personal', 'travel', 'deadline'] as const

const hhmm = z.string().regex(/^\d{1,2}:\d{2}$/)
// http(s) or an in-app path; anything else (javascript:, data:) is rejected
const url = z.string().refine(u => /^https?:\/\//.test(u) || /^\/(?!\/)/.test(u), 'http(s) or /path only')
const optUrl = url.nullish().catch(null)
const area = z.enum(BRIEF_AREAS).catch('life')
const priority = z.enum(BRIEF_PRIORITIES).catch('p3')

export const briefEventSchema = z.object({
  start: hhmm.nullish().catch(null),          // null = all-day
  end: hhmm.nullish().catch(null),
  title: z.string().min(1),
  area,
  kind: z.enum(EVENT_KINDS).catch('meeting'),
  priority: priority.optional(),
  location: z.string().nullish().catch(null),
  url: optUrl,
  note: z.string().nullish().catch(null),     // prep / context, one line
  optional: z.boolean().optional().catch(false),
})
export type BriefEvent = z.infer<typeof briefEventSchema>

export const briefItemSchema = z.object({
  title: z.string().min(1),
  detail: z.string().nullish().catch(null),
  area,
  priority,
  status: z.enum(ITEM_STATUSES).catch('fyi'),
  source: z.object({ label: z.string(), url: optUrl }).nullish().catch(null),
  due: z.string().nullish().catch(null),      // free text: "today 5 PM", "Fri"
  action: z.object({ label: z.string(), url }).nullish().catch(null),
})
export type BriefItem = z.infer<typeof briefItemSchema>

export const briefPayloadSchema = z.object({
  version: z.literal(2).catch(2),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  generated_at: z.string().nullish().catch(null),
  day_type: z.enum(['heavy', 'normal', 'open']).catch('normal'),
  headline: z.string().min(1),
  subhead: z.string().nullish().catch(null),
  focus: z.array(z.object({ text: z.string().min(1), area })).max(5).catch([]),
  timeline: z.array(briefEventSchema).catch([]),
  items: z.array(briefItemSchema).catch([]),
  tomorrow: z.object({
    summary: z.string().nullish().catch(null),
    events: z.array(briefEventSchema).catch([]),
  }).nullish().catch(null),
  sources: z.array(z.object({
    name: z.string(),
    ok: z.boolean(),
    note: z.string().nullish().catch(null),
  })).catch([]),
})
export type BriefPayload = z.infer<typeof briefPayloadSchema>

export function parseBrief(raw: unknown): { ok: true; brief: BriefPayload } | { ok: false; error: string } {
  const res = briefPayloadSchema.safeParse(raw)
  if (res.success) return { ok: true, brief: res.data }
  return { ok: false, error: res.error.issues.slice(0, 3).map(i => `${i.path.join('.')}: ${i.message}`).join('; ') }
}

const PRIORITY_RANK: Record<BriefPriority, number> = { p1: 0, p2: 1, p3: 2 }

export function sortItems(items: BriefItem[]): BriefItem[] {
  return [...items].sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority])
}

/** "13:30" → minutes after midnight */
export function toMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

/** "13:30" → "1:30 PM" */
export function fmtTime(t: string): string {
  const [h, m] = t.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return m === 0 ? `${h12} ${suffix}` : `${h12}:${String(m).padStart(2, '0')} ${suffix}`
}
