import { Cake, Bell, UserRound } from 'lucide-react'
import type { CRMRow } from '@/types/entities'
import type { UpcomingPersonItem } from '@/lib/queries'
import { ReminderDoneButton } from './reminder-done-button'

const MS_PER_DAY = 86_400_000

/** Whole days from `from` to `to` (both 'YYYY-MM-DD'); negative when `to` is earlier. */
function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / MS_PER_DAY)
}

function shortDate(ymd: string): string {
  return new Date(`${ymd}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

function whenLabel(date: string, today: string): { text: string; overdue: boolean } {
  const d = daysBetween(today, date)
  if (d < 0) return { text: `${-d}d overdue`, overdue: true }
  if (d === 0) return { text: 'Today', overdue: false }
  if (d === 1) return { text: 'Tomorrow', overdue: false }
  return { text: shortDate(date), overdue: false }
}

const rowBase = 'flex items-center gap-3 px-4 py-2'
const divider = 'border-t border-stone-100 dark:border-stone-800'

export function PeopleRows({ stale, upcoming, today }: {
  stale: CRMRow[]
  upcoming: UpcomingPersonItem[]
  today: string
}) {
  if (stale.length === 0 && upcoming.length === 0) {
    return <div className="px-4 py-3 text-xs text-muted italic">Nobody to reach out to right now.</div>
  }

  return (
    <div>
      {upcoming.map((item, idx) => {
        const when = whenLabel(item.date, today)
        const Icon = item.kind === 'birthday' ? Cake : Bell
        return (
          <div key={item.key} className={`${rowBase} ${idx > 0 ? divider : ''}`}>
            <Icon size={14} className="text-muted shrink-0" aria-hidden="true" />
            <p className="text-sm text-stone-800 dark:text-stone-200 flex-1 truncate">
              {item.personName}
              <span className="text-muted"> · {item.title}</span>
            </p>
            <span className={`text-xs shrink-0 tabular-nums ${when.overdue ? 'text-red-700 dark:text-red-400' : 'text-muted'}`}>
              {when.text}
            </span>
            {item.reminderId != null && <ReminderDoneButton id={item.reminderId} title={item.title} />}
          </div>
        )
      })}

      {stale.map((p, idx) => {
        const overdueDays = p.next_touch_date ? Math.max(0, daysBetween(p.next_touch_date, today)) : 0
        return (
          <div key={`s${p.id}`} className={`${rowBase} ${idx > 0 || upcoming.length > 0 ? divider : ''}`}>
            <UserRound size={14} className="text-muted shrink-0" aria-hidden="true" />
            <p className="text-sm text-stone-800 dark:text-stone-200 flex-1 truncate">
              {p.name}
              <span className="text-muted">
                {' · '}
                {p.last_contact_date ? `last ${shortDate(p.last_contact_date)}` : 'no contact logged'}
              </span>
            </p>
            <span className="text-xs shrink-0 tabular-nums text-amber-700 dark:text-amber-400">
              {overdueDays > 0 ? `${overdueDays}d overdue` : 'Due'}
            </span>
          </div>
        )
      })}
    </div>
  )
}
