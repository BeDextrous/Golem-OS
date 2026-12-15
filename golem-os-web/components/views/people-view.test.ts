import { createElement } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'

vi.mock('@/app/actions/people', () => ({ completeReminder: vi.fn() }))
vi.mock('@/app/actions/crud', () => ({ createRow: vi.fn(), updateRow: vi.fn(), deleteRow: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))
vi.mock('react-hot-toast', () => ({ default: { error: vi.fn(), success: vi.fn() } }))

import { PeopleView } from './people-view'
import type { CRMRow } from '@/types/entities'
import type { UpcomingPersonItem } from '@/lib/queries'

const person = (over: Partial<CRMRow>): CRMRow => ({
  id: 1, user_id: 'u', name: 'Alice', role: null, company: null, email: null, linkedin_url: null,
  last_contact_date: null, tags: null, pillar: null, interaction_log: null, created_at: '', updated_at: '',
  archived_at: null, birthday: null, cadence_days: null, contact_type: null, how_met: null,
  introduced_by: null, next_touch_date: null, phone: null, ...over,
} as CRMRow)

const TODAY = '2026-12-15'
const render = (props: Parameters<typeof PeopleView>[0]) => renderToStaticMarkup(createElement(PeopleView, props))

describe('PeopleView', () => {
  it('shows empty states with no data', () => {
    const html = render({ people: [], stale: [], upcoming: [], today: TODAY })
    expect(html).toContain('Nobody to reach out to right now.')
    expect(html).toContain('No people yet.')
  })

  it('renders reminders with a done button, birthdays without, and overdue contacts', () => {
    const upcoming: UpcomingPersonItem[] = [
      { key: 'r1', kind: 'reminder', personId: 1, personName: 'Alice', title: 'Send intro', date: '2026-12-10', reminderId: 1 },
      { key: 'b2', kind: 'birthday', personId: 2, personName: 'Bob', title: 'Birthday', date: '2026-12-16' },
    ]
    const stale = [person({ id: 3, name: 'Cara', last_contact_date: '2026-10-01', next_touch_date: '2026-11-01', cadence_days: 30 })]
    const html = render({
      people: [person({ id: 1 }), person({ id: 3, name: 'Cara', company: 'Acme', role: 'CFO' })],
      stale, upcoming, today: TODAY,
    })
    expect(html).toContain('5d overdue')   // reminder due 12-10, today 12-15
    expect(html).toContain('Tomorrow')     // Bob's birthday
    expect(html).toContain('44d overdue')  // Cara: next touch 11-01 -> 12-15
    expect(html).toContain('Mark &quot;Send intro&quot; done')
    expect(html.match(/Mark &quot;/g)).toHaveLength(1) // only the reminder has a done button
    expect(html).toContain('CFO · Acme')
    expect(html).toContain('Needs attention · 3')
    expect(html).toContain('Add person')
    expect(html).toContain('Log contact with Alice')
    expect(html).toContain('Add reminder for Cara')
  })

  it('shows the search box only once the list is long enough to need it', () => {
    const few = render({ people: [person({ id: 1 })], stale: [], upcoming: [], today: TODAY })
    expect(few).not.toContain('Search people')
    const many = render({
      people: Array.from({ length: 7 }, (_, i) => person({ id: i + 1, name: `P${i}` })),
      stale: [], upcoming: [], today: TODAY,
    })
    expect(many).toContain('Search people')
  })
})
