import { describe, expect, it } from 'vitest'
import { addDays, nextDueAfter, nextTouchDate } from './people-dates'

describe('nextDueAfter', () => {
  it('returns null for one-off reminders', () => {
    expect(nextDueAfter('2026-12-01', 'once', '2026-12-15')).toBeNull()
  })

  it('yearly: next year when completed around the due date', () => {
    expect(nextDueAfter('2026-05-05', 'yearly', '2026-05-06')).toBe('2027-05-05')
    expect(nextDueAfter('2026-05-05', 'yearly', '2026-05-05')).toBe('2027-05-05')
  })

  it('yearly: skips every missed year so it does not reappear overdue', () => {
    expect(nextDueAfter('2023-05-05', 'yearly', '2026-12-15')).toBe('2027-05-05')
  })

  it('yearly: an early completion still lands strictly after today', () => {
    // due next spring, completed now: first step is already in the future
    expect(nextDueAfter('2027-05-05', 'yearly', '2026-12-15')).toBe('2028-05-05')
  })

  it('yearly: Feb 29 clamps to Feb 28 in non-leap years and returns in leap years', () => {
    expect(nextDueAfter('2024-02-29', 'yearly', '2024-03-01')).toBe('2025-02-28')
    expect(nextDueAfter('2024-02-29', 'yearly', '2027-03-01')).toBe('2028-02-29')
  })

  it('monthly: next month, rolling the year over in December', () => {
    expect(nextDueAfter('2026-12-10', 'monthly', '2026-12-15')).toBe('2027-01-10')
  })

  it('monthly: clamps to month end but recovers the original day', () => {
    expect(nextDueAfter('2026-01-31', 'monthly', '2026-01-31')).toBe('2026-02-28')
    expect(nextDueAfter('2026-01-31', 'monthly', '2026-02-28')).toBe('2026-03-31')
  })

  it('monthly: skips missed months', () => {
    expect(nextDueAfter('2026-06-10', 'monthly', '2026-12-15')).toBe('2027-01-10')
  })
})

describe('addDays', () => {
  it('crosses month and year boundaries', () => {
    expect(addDays('2026-12-15', 30)).toBe('2027-01-14')
    expect(addDays('2026-02-27', 2)).toBe('2026-03-01')
    expect(addDays('2024-02-27', 2)).toBe('2024-02-29')
  })
})

describe('nextTouchDate', () => {
  it('is null without a cadence', () => {
    expect(nextTouchDate('2026-12-01', null, '2026-12-15')).toBeNull()
    expect(nextTouchDate('2026-12-01', 0, '2026-12-15')).toBeNull()
  })
  it('counts from the last contact when there is one', () => {
    expect(nextTouchDate('2026-10-01', 30, '2026-12-15')).toBe('2026-10-31')
  })
  it('starts the clock today when nobody has been contacted yet', () => {
    expect(nextTouchDate(null, 30, '2026-12-15')).toBe('2027-01-14')
  })
})
