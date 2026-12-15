import { PeopleRows } from '@/components/dashboard/people-rows'
import { PeopleList } from '@/components/people/people-list'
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

      <PeopleList people={people} today={today} />
    </div>
  )
}
