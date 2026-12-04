import { describe, expect, it } from 'vitest'
import { ledgerMatchesGroup, monthlyInterest, studentLoanGroup, summarizeDebts, type DebtLike } from './debt-math'

const d = (o: Partial<DebtLike>): DebtLike => ({
  balance: 0, apr: null, min_payment: null, credit_limit: null, kind: 'credit_card', status: 'active', ...o,
})

describe('monthlyInterest', () => {
  it('is balance x APR / 12', () => {
    expect(monthlyInterest({ balance: 12000, apr: 24 })).toBe(240)
  })
  it('is 0 with no APR', () => {
    expect(monthlyInterest({ balance: 5000, apr: null })).toBe(0)
  })
})

describe('summarizeDebts', () => {
  it('returns zeros and nulls for no debts', () => {
    expect(summarizeDebts([])).toEqual({
      total: 0, monthlyMinimum: 0, monthlyInterest: 0, weightedApr: null, cardUtilization: null, activeCount: 0,
    })
  })

  it('ignores paid-off debts', () => {
    const s = summarizeDebts([d({ balance: 1000, apr: 20, min_payment: 50 }), d({ balance: 9999, apr: 30, min_payment: 999, status: 'paid_off' })])
    expect(s.total).toBe(1000)
    expect(s.monthlyMinimum).toBe(50)
    expect(s.activeCount).toBe(1)
  })

  it('weights APR by balance', () => {
    const s = summarizeDebts([d({ balance: 3000, apr: 10 }), d({ balance: 1000, apr: 30 })])
    expect(s.weightedApr).toBe(15)
  })

  it('leaves debts with no APR out of the weighted average but not out of the total', () => {
    const s = summarizeDebts([d({ balance: 1000, apr: 20 }), d({ balance: 5000, apr: null })])
    expect(s.weightedApr).toBe(20)
    expect(s.total).toBe(6000)
  })

  it('computes card utilization from cards with a limit only', () => {
    const s = summarizeDebts([
      d({ balance: 2500, credit_limit: 10000 }),
      d({ balance: 40000, kind: 'student_loan', credit_limit: 99999 }),
      d({ balance: 900, credit_limit: null }),
    ])
    expect(s.cardUtilization).toBe(25)
  })

  it('sums monthly interest across debts', () => {
    const s = summarizeDebts([d({ balance: 12000, apr: 24 }), d({ balance: 6000, apr: 12 })])
    expect(s.monthlyInterest).toBe(300)
  })
})

describe('studentLoanGroup', () => {
  it('groups student loans by servicer and ignores other debts', () => {
    expect(studentLoanGroup({ kind: 'student_loan', name: 'Federal student loan (Aidvantage) A', lender: 'Dept of Ed / Aidvantage' })).toBe('Federal (Aidvantage)')
    expect(studentLoanGroup({ kind: 'student_loan', name: 'SoFi student loan', lender: null })).toBe('SoFi')
    expect(studentLoanGroup({ kind: 'student_loan', name: 'Nelnet', lender: 'Nelnet' })).toBe('Nelnet')
    expect(studentLoanGroup({ kind: 'credit_card', name: 'SoFi card', lender: 'SoFi' })).toBeNull()
  })
  it('matches ledger payment categories to a group', () => {
    expect(ledgerMatchesGroup('Student loan (SoFi)', 'SoFi')).toBe(true)
    expect(ledgerMatchesGroup('Student loan (SoFi)', 'Federal (Aidvantage)')).toBe(false)
    expect(ledgerMatchesGroup('Shopping', 'SoFi')).toBe(false)
  })
})
