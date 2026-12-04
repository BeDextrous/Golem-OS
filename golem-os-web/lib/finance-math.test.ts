import { describe, expect, it } from 'vitest'
import {
  addMonths, debtToIncome, gradeDti, gradeSavingsRate, isCardPayment, isLoanPayment, monthlySeries,
  pctChange, ratesOfChange, spendByCategory, totals, type LedgerLike,
} from './finance-math'

const r = (entry_date: string, amount: number, category: string | null = null): LedgerLike => ({ entry_date, amount, category })

describe('addMonths', () => {
  it('rolls over years both ways', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2026-01', -1)).toBe('2025-12')
    expect(addMonths('2026-08', -12)).toBe('2025-08')
  })
})

describe('monthlySeries', () => {
  it('splits in and out per month and fills empty months with zero', () => {
    const s = monthlySeries([r('2026-01-05', 1000), r('2026-01-20', -400), r('2026-03-01', -50)])
    expect(s.map(p => p.month)).toEqual(['2026-01', '2026-02', '2026-03'])
    expect(s[0]).toMatchObject({ inflow: 1000, outflow: 400, net: 600, savingsRate: 60, count: 2 })
    expect(s[1]).toMatchObject({ inflow: 0, outflow: 0, net: 0, savingsRate: null })
    expect(s[2]).toMatchObject({ inflow: 0, outflow: 50, net: -50, savingsRate: null })
  })
  it('is empty with no rows', () => {
    expect(monthlySeries([])).toEqual([])
  })
})

describe('pctChange', () => {
  it('handles a zero base and negative bases', () => {
    expect(pctChange(5, 0)).toBeNull()
    expect(pctChange(150, 100)).toBe(50)
    expect(pctChange(-50, -100)).toBe(50)
  })
})

describe('totals', () => {
  it('sums and computes savings rate', () => {
    const t = totals(monthlySeries([r('2026-01-01', 2000), r('2026-01-02', -500), r('2026-02-01', 2000), r('2026-02-02', -1500)]))
    expect(t).toEqual({ inflow: 4000, outflow: 2000, net: 2000, savingsRate: 50, months: 2 })
  })
})

describe('ratesOfChange', () => {
  it('compares last month, last quarter, and the same month a year ago', () => {
    const rows: LedgerLike[] = []
    for (let i = 0; i < 13; i++) {
      const m = addMonths('2025-08', i)
      rows.push(r(`${m}-01`, 1000 + i * 100), r(`${m}-02`, -500))
    }
    const roc = ratesOfChange(monthlySeries(rows))
    expect(roc.mom.inflow).toBe(pctChange(2200, 2100))
    expect(roc.mom.outflow).toBe(0)
    expect(roc.yoy.inflow).toBe(pctChange(2200, 1000))
    expect(roc.q.inflow).toBe(pctChange(2100, 1800))
  })
  it('leaves quarter and year null when history is short', () => {
    const roc = ratesOfChange(monthlySeries([r('2026-01-01', 100), r('2026-02-01', 200)]))
    expect(roc.mom.inflow).toBe(100)
    expect(roc.q.inflow).toBeNull()
    expect(roc.yoy.inflow).toBeNull()
  })
})

describe('spendByCategory', () => {
  it('totals spending in the window and the same-length window before it', () => {
    const rows = [
      r('2026-05-01', -100, 'Food'), r('2026-06-01', -300, 'Food'), r('2026-06-02', -50, 'Rent'),
      r('2026-03-01', -80, 'Food'), r('2026-04-01', -20, 'Food'), r('2026-06-03', 999, 'Payroll'),
    ]
    expect(spendByCategory(rows, '2026-05', '2026-06')).toEqual([
      { category: 'Food', total: 400, previous: 100 },
      { category: 'Rent', total: 50, previous: 0 },
    ])
  })
})

describe('debtToIncome', () => {
  it('uses the last N months of income for both views', () => {
    const rows = [
      r('2026-01-01', 9000, 'Payroll'), r('2026-01-02', -3000, 'Student loan (SoFi)'),
      r('2026-02-01', 9000, 'Payroll'), r('2026-02-02', -3000, 'Student loan (SoFi)'),
      r('2026-02-03', -5000, 'Chase and other card payments'),
    ]
    const d = debtToIncome(rows, monthlySeries(rows), 3600, 3)
    expect(d.monthlyIncome).toBe(9000)
    expect(d.minimumsDti).toBe(40)
    expect(d.monthlyLoanPayments).toBe(3000)
    expect(d.paidDti).toBe(33.33)
  })
  it('is null with no income', () => {
    expect(debtToIncome([], [], 500).minimumsDti).toBeNull()
  })
})

describe('classification and grades', () => {
  it('treats loans as debt service but not card statement payments', () => {
    expect(isLoanPayment('Student loan (SoFi)')).toBe(true)
    expect(isLoanPayment('Installment loans')).toBe(true)
    expect(isLoanPayment('Affirm')).toBe(true)
    expect(isLoanPayment('Chase and other card payments')).toBe(false)
    expect(isLoanPayment('Card interest and fees')).toBe(false)
    expect(isCardPayment('Chase and other card payments')).toBe(true)
    expect(isCardPayment('Card interest and fees')).toBe(false)
  })
  it('grades on the documented thresholds', () => {
    expect(gradeSavingsRate(25)).toBe('good')
    expect(gradeSavingsRate(-1)).toBe('bad')
    expect(gradeDti(36)).toBe('ok')
    expect(gradeDti(37)).toBe('bad')
    expect(gradeDti(null)).toBe('unknown')
  })
})
