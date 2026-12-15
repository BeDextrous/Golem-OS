'use client'
import { useMemo, useState } from 'react'
import { BellPlus, MessageSquarePlus, Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui'
import type { CRMRow } from '@/types/entities'
import { PersonDrawer } from './person-drawer'
import { LogContactDrawer } from './log-contact-drawer'
import { ReminderDrawer } from './reminder-drawer'

type Active = { drawer: 'person' | 'log' | 'remind'; person: CRMRow | null; nonce: number }

function shortDate(ymd: string): string {
  return new Date(`${ymd}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

const iconBtn =
  'w-8 h-8 pointer-coarse:w-11 pointer-coarse:h-11 flex items-center justify-center rounded-md text-muted ' +
  'hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors'

/** The "Everyone" list plus add, edit, log-contact and reminder drawers. */
export function PeopleList({ people, today }: { people: CRMRow[]; today: string }) {
  const [active, setActive] = useState<Active | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')

  // A new nonce per open remounts the drawers (via `key`) so their forms start fresh.
  const open = (drawer: Active['drawer'], person: CRMRow | null) => {
    setActive(a => ({ drawer, person, nonce: (a?.nonce ?? 0) + 1 }))
    setIsOpen(true)
  }
  // Keep `active` while closing so the drawer content does not change during the slide-out.
  const close = () => setIsOpen(false)

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return people
    return people.filter(p => [p.name, p.company, p.role, p.tags].some(v => v?.toLowerCase().includes(q)))
  }, [people, query])

  return (
    <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-stone-100 dark:border-stone-800">
        <p className="text-xs font-bold uppercase tracking-widest text-muted">Everyone · {people.length}</p>
        <Button size="sm" onClick={() => open('person', null)}>
          <Plus size={14} aria-hidden="true" /> Add person
        </Button>
      </div>

      {people.length > 6 && (
        <div className="px-4 py-2 border-b border-stone-100 dark:border-stone-800 relative">
          <Search size={13} className="absolute left-7 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search name, company, tag"
            aria-label="Search people"
            className="w-full h-8 pointer-coarse:h-11 pl-8 pr-3 text-sm rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-50 placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-stone-400"
          />
        </div>
      )}

      {people.length === 0 ? (
        <div className="px-4 py-3 text-xs text-muted italic">No people yet.</div>
      ) : shown.length === 0 ? (
        <div className="px-4 py-3 text-xs text-muted italic">Nobody matches.</div>
      ) : (
        <ul>
          {shown.map((p, idx) => (
            <li key={p.id} className={`flex items-center gap-2 px-4 py-1.5 ${idx > 0 ? 'border-t border-stone-100 dark:border-stone-800' : ''}`}>
              <button type="button" onClick={() => open('person', p)} className="flex-1 min-w-0 flex items-center gap-3 text-left py-1">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-stone-800 dark:text-stone-200 truncate">{p.name}</p>
                  {(p.company || p.role) && (
                    <p className="text-xs text-muted truncate">{[p.role, p.company].filter(Boolean).join(' · ')}</p>
                  )}
                </div>
                {p.pillar && <span className="text-xs text-muted capitalize shrink-0 hidden sm:inline">{p.pillar}</span>}
                <div className="text-right shrink-0 text-xs tabular-nums">
                  <p className="text-muted">{p.last_contact_date ? `Last ${shortDate(p.last_contact_date)}` : 'No contact logged'}</p>
                  {p.next_touch_date && (
                    <p className={p.next_touch_date <= today ? 'text-amber-700 dark:text-amber-400' : 'text-muted'}>
                      Next {shortDate(p.next_touch_date)}
                    </p>
                  )}
                </div>
              </button>
              <button type="button" className={iconBtn} onClick={() => open('log', p)}
                aria-label={`Log contact with ${p.name}`} title="Log contact">
                <MessageSquarePlus size={15} aria-hidden="true" />
              </button>
              <button type="button" className={iconBtn} onClick={() => open('remind', p)}
                aria-label={`Add reminder for ${p.name}`} title="Add reminder">
                <BellPlus size={15} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <PersonDrawer key={`p${active?.nonce ?? 0}`} open={isOpen && active?.drawer === 'person'} onClose={close}
        person={active?.drawer === 'person' ? active.person : null} people={people} today={today} />
      <LogContactDrawer key={`l${active?.nonce ?? 0}`} open={isOpen && active?.drawer === 'log'} onClose={close}
        person={active?.drawer === 'log' ? active.person : null} today={today} />
      <ReminderDrawer key={`r${active?.nonce ?? 0}`} open={isOpen && active?.drawer === 'remind'} onClose={close}
        person={active?.drawer === 'remind' ? active.person : null} today={today} />
    </div>
  )
}
