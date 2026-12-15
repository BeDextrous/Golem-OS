import { describe, it, expect } from 'vitest'
import { parseBrief, sortItems, fmtTime } from './schema'

const base = {
  version: 2,
  date: '2026-12-15',
  day_type: 'normal',
  headline: 'Meetings bookend the day.',
  focus: [],
  timeline: [],
  items: [],
  sources: [],
}

describe('parseBrief', () => {
  it('accepts a minimal brief', () => {
    expect(parseBrief(base).ok).toBe(true)
  })

  it('falls back on unknown area / priority instead of failing', () => {
    const r = parseBrief({ ...base, items: [{ title: 'x', area: 'mars', priority: 'p9', status: 'needs_you' }] })
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.brief.items[0]).toMatchObject({ area: 'life', priority: 'p3' })
  })

  it('drops unsafe links', () => {
    const r = parseBrief({ ...base, items: [{ title: 'x', area: 'life', priority: 'p1', status: 'fyi', source: { label: 'mail', url: 'javascript:alert(1)' } }] })
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.brief.items[0].source?.url).toBeNull()
  })

  it('rejects a brief without a headline', () => {
    expect(parseBrief({ ...base, headline: '' }).ok).toBe(false)
  })
})

describe('helpers', () => {
  it('sorts by priority', () => {
    const items = ['p3', 'p1', 'p2'].map(p => ({ title: p, priority: p, area: 'life', status: 'needs_you' })) as never[]
    expect(sortItems(items).map((i: { priority: string }) => i.priority)).toEqual(['p1', 'p2', 'p3'])
  })
  it('formats times', () => {
    expect(fmtTime('13:30')).toBe('1:30 PM')
    expect(fmtTime('09:00')).toBe('9 AM')
    expect(fmtTime('00:15')).toBe('12:15 AM')
  })
})
