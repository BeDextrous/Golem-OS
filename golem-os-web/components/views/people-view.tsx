import { PeopleRows } from '@/components/dashboard/people-rows'
import type { CRMRow } from '@/types/entities'
import type { UpcomingPersonItem } from '@/lib/queries'

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-stone-100 dark:border-stone-800">
        <p className="text-xs font-bold uppercase tracking-widest text-muted">{title}</p>
      </div>
      {children}
    </div>
  )
}

function shortDate(ymd: string): string {
  return new Date(`${ymd}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

export function PeopleView({ people, stale, upcoming, today }: {
  people: CRMRow[]
  stale: CRMRow[]
  upcoming: UpcomingPersonItem[]
  today: string
}) {
  const attention = stale.length + upcoming.length

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-stone-900 dark:text-stone-50">People</h1>
        <p className="text-sm text-muted mt-0.5">
          {people.length} {people.length === 1 ? 'person' : 'people'} · reminders and birthdays in the next 60 days
        </p>
      </div>

      <Card title={`Needs attention · ${attention}`}>
        <PeopleRows stale={stale} upcoming={upcoming} today={today} />
      </Card>

      <Card title={`Everyone · ${people.length}`}>
        {people.length === 0 ? (
          <div className="px-4 py-3 text-xs text-muted italic">No people yet.</div>
        ) : (
          <ul>
            {people.map((p, idx) => (
              <li
                key={p.id}
                className={`flex items-center gap-3 px-4 py-2.5 ${idx > 0 ? 'border-t border-stone-100 dark:border-stone-800' : ''}`}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-stone-800 dark:text-stone-200 truncate">{p.name}</p>
                  {(p.company || p.role) && (
                    <p className="text-xs text-muted truncate">{[p.role, p.company].filter(Boolean).join(' · ')}</p>
                  )}
                </div>
                {p.pillar && <span className="text-xs text-muted capitalize shrink-0 hidden sm:inline">{p.pillar}</span>}
                <div className="text-right shrink-0 text-xs tabular-nums">
                  <p className="text-muted">
                    {p.last_contact_date ? `Last ${shortDate(p.last_contact_date)}` : 'No contact logged'}
                  </p>
                  {p.next_touch_date && (
                    <p className={p.next_touch_date <= today ? 'text-amber-700 dark:text-amber-400' : 'text-muted'}>
                      Next {shortDate(p.next_touch_date)}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
