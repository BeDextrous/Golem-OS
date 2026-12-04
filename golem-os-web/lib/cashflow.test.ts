import { describe, expect, it } from 'vitest'
import { monthsToPayoff, plannerStats, spendingByCategory, summarizeMonths } from './cashflow'

const rows = [
  { entry_date: '2026-03-20', amount: -100, category: 'Travel' },
  { entry_date: '2026-04-10', amount: 5000, category: 'Payroll' },
  { entry_date: '2026-04-15', amount: -1200, category: 'Housing' },
  { entry_date: '2026-04-20', amount: -300, category: 'Travel' },
  { entry_date: '2026-05-10', amount: 4000, category: 'Payroll' },
  { entry_date: '2026-05-12', amount: -2000, category: null },
]

describe('summarizeMonths', () => {
  it('groups by month, sorted, with net and completeness', () => {
    const m = summarizeMonths(rows)
    expect(m.map(x => x.month)).toEqual(['2026-03', '2026-04', '2026-05'])
    expect(m[1]).toMatchObject({ income: 5000, spending: 1500, net: 3500, complete: true })
    expect(m[0].complete).toBe(false)
  })
  it('ignores bad dates', () => {
    expect(summarizeMonths([{ entry_date: 'x', amount: 5, category: null }])).toEqual([])
  })
})

describe('spendingByCategory', () => {
  it('sums expenses only, largest first, null as Uncategorized', () => {
    expect(spendingByCategory(rows)).toEqual([
      { category: 'Uncategorized', total: 2000 },
      { category: 'Housing', total: 1200 },
      { category: 'Travel', total: 400 },
    ])
  })
  it('can filter to months', () => {
    expect(spendingByCategory(rows, ['2026-03'])).toEqual([{ category: 'Travel', total: 100 }])
  })
})

describe('plannerStats', () => {
  it('averages complete months only', () => {
    const s = plannerStats(summarizeMonths(rows))
    expect(s).toMatchObject({ months: 2, avgIncome: 4500, avgSpending: 1750, avgNet: 2750 })
    expect(s.savingsRate).toBeCloseTo(61.11, 1)
  })
  it('handles no data', () => {
    expect(plannerStats([]).savingsRate).toBeNull()
  })
})

describe('monthsToPayoff', () => {
  it('rounds up, null without surplus, 0 without debt', () => {
    expect(monthsToPayoff(1000, 300)).toBe(4)
    expect(monthsToPayoff(1000, 0)).toBeNull()
    expect(monthsToPayoff(0, 0)).toBe(0)
  })
})
