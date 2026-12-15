import { describe, expect, it } from 'vitest'
import { buildPersonPayload, type PersonForm } from './people-form'
import { TABLE_SCHEMAS } from './validation'

const blank: PersonForm = {
  name: 'Pat', company: '', role: '', email: '', phone: '', pillar: '', contact_type: '',
  birthday: '', cadence: '', how_met: '', introduced_by: '', tags: '', comments: '',
}
const TODAY = '2026-12-15'

describe('buildPersonPayload', () => {
  it('a new person with a cadence starts the clock today', () => {
    const p = buildPersonPayload({ ...blank, cadence: '30' }, null, TODAY)
    expect(p.cadence_days).toBe(30)
    expect(p.next_touch_date).toBe('2027-01-14')
  })

  it('a new person without a cadence writes no next touch (the column defaults to null)', () => {
    const p = buildPersonPayload(blank, null, TODAY)
    expect(p.cadence_days).toBeNull()
    expect(p).not.toHaveProperty('next_touch_date')
  })

  it('changing cadence on someone already contacted counts from the last contact', () => {
    const p = buildPersonPayload({ ...blank, cadence: '90' }, { cadence_days: 30, last_contact_date: '2026-10-01' }, TODAY)
    expect(p.next_touch_date).toBe('2026-12-30')
  })

  it('leaves next_touch_date to the trigger when the cadence is unchanged', () => {
    const p = buildPersonPayload({ ...blank, cadence: '30', company: 'Acme' }, { cadence_days: 30, last_contact_date: '2026-10-01' }, TODAY)
    expect(p).not.toHaveProperty('next_touch_date')
  })

  it('clearing the cadence clears next_touch_date', () => {
    const p = buildPersonPayload(blank, { cadence_days: 30, last_contact_date: '2026-10-01' }, TODAY)
    expect(p.cadence_days).toBeNull()
    expect(p.next_touch_date).toBeNull()
  })

  it('carries comments through, and blank comments become null', () => {
    expect(buildPersonPayload({ ...blank, comments: 'Met at the offsite' }, null, TODAY).comments).toBe('Met at the offsite')
    const r = TABLE_SCHEMAS.crm.safeParse(buildPersonPayload(blank, null, TODAY))
    expect(r.success && r.data.comments).toBeNull()
  })

  it('turns introduced_by into a number or null', () => {
    expect(buildPersonPayload({ ...blank, introduced_by: '7' }, null, TODAY).introduced_by).toBe(7)
    expect(buildPersonPayload(blank, null, TODAY).introduced_by).toBeNull()
  })

  it('produces a payload the crm schema accepts, blanks and all', () => {
    const r = TABLE_SCHEMAS.crm.safeParse(buildPersonPayload({ ...blank, cadence: '30', pillar: 'life', contact_type: 'friend', birthday: '1990-05-05' }, null, TODAY))
    if (!r.success) throw new Error(r.error.issues[0].message)
    expect(r.data.company).toBeNull()
    expect(r.data.cadence_days).toBe(30)
  })
})
