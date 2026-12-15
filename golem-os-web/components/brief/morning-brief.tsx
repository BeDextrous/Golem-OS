import { getMorningBrief } from '@/lib/queries'
import { parseBrief, BRIEF_AREAS, type BriefArea } from '@/lib/brief/schema'
import type { TaskRow } from '@/types/entities'
import { BriefView, BriefEmpty, type LiveTask } from './brief-view'

/** Task → brief life area: HEALTH-tagged Life tasks get their own colour, everything else follows its pillar. */
export function taskArea(t: Pick<TaskRow, 'pillar' | 'area'>): BriefArea {
  if (t.area?.toUpperCase() === 'HEALTH') return 'health'
  return (BRIEF_AREAS as readonly string[]).includes(t.pillar ?? '') ? (t.pillar as BriefArea) : 'life'
}

export function toLiveTasks(openTasks: TaskRow[], today: string): LiveTask[] {
  const rank = (p: string | null) => (p === 'High' ? 0 : p === 'Medium' ? 1 : 2)
  return openTasks
    .filter(t => t.due_date && t.due_date <= today)
    .map(t => ({
      id: t.id, name: t.name, due_date: t.due_date, priority: t.priority,
      area: taskArea(t), overdue: (t.due_date ?? '') < today,
    }))
    .sort((a, b) => rank(a.priority) - rank(b.priority) || (a.due_date ?? '').localeCompare(b.due_date ?? ''))
}

export async function MorningBrief({ date, today, openTasks, variant = 'full' }: {
  /** Which brief to show (falls back to the latest one on or before it) */
  date: string
  today: string
  openTasks: TaskRow[]
  variant?: 'home' | 'full'
}) {
  let result: Awaited<ReturnType<typeof getMorningBrief>>
  try {
    result = await getMorningBrief(date)
  } catch {
    return <BriefEmpty message="The morning brief couldn't be loaded right now." />
  }
  if (!result.row) {
    return <BriefEmpty message="No morning brief yet. The first one lands tomorrow at 7:30 AM." />
  }
  const parsed = parseBrief(result.row.payload)
  if (!parsed.ok) {
    return <BriefEmpty message={`This brief didn't match the expected format (${parsed.error}).`} />
  }
  return (
    <BriefView
      brief={parsed.brief}
      liveTasks={toLiveTasks(openTasks, today)}
      today={today}
      variant={variant}
      prevDate={result.prevDate}
      nextDate={result.nextDate}
    />
  )
}
