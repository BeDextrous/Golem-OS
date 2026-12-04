// Pure math behind the finances dashboards. Kept out of the views so it can be tested.
//
// Sign convention (same as the finances table): positive amount = money in,
// negative amount = money out.

export interface LedgerLike {
  entry_date: string | null
  amount: number | null
  category: string | null
}

export interface MonthPoint {
  /** YYYY-MM */
  month: string
  inflow: number
  /** Positive number: total money out that month. */
  outflow: number
  net: number
  /** net / inflow in percent, or null when nothing came in. */
  savingsRate: number | null
  count: number
}

export interface CategoryTotal {
  category: string
  total: number
  /** Total over the comparison period of the same length just before, for the change column. */
  previous: number
}

const round2 = (n: number) => Math.round(n * 100) / 100

export const monthOf = (date: string | null | undefined) => (date ?? '').slice(0, 7)

/** Next calendar month, YYYY-MM. */
export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number)
  const idx = y * 12 + (m - 1) + n
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, '0')}`
}

export function monthsBetween(from: string, to: string): number {
  const [fy, fm] = from.split('-').map(Number)
  const [ty, tm] = to.split('-').map(Number)
  return (ty * 12 + tm) - (fy * 12 + fm)
}

/** "2026-08" -> "Aug 2026" (or "Aug" when short). */
export function monthLabel(month: string, short = false): string {
  const [y, m] = month.split('-').map(Number)
  const name = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })
  return short ? name : `${name} ${y}`
}

/**
 * One point per calendar month from the first to the last month that has entries,
 * with empty months filled in as zero so gaps show up instead of vanishing.
 */
export function monthlySeries(rows: LedgerLike[]): MonthPoint[] {
  const map = new Map<string, { inflow: number; outflow: number; count: number }>()
  for (const r of rows) {
    const m = monthOf(r.entry_date)
    if (!/^\d{4}-\d{2}$/.test(m)) continue
    const a = r.amount ?? 0
    const cur = map.get(m) ?? { inflow: 0, outflow: 0, count: 0 }
    if (a >= 0) cur.inflow += a
    else cur.outflow += -a
    cur.count += 1
    map.set(m, cur)
  }
  if (map.size === 0) return []
  const keys = [...map.keys()].sort()
  const out: MonthPoint[] = []
  for (let m = keys[0]; m <= keys[keys.length - 1]; m = addMonths(m, 1)) {
    const v = map.get(m) ?? { inflow: 0, outflow: 0, count: 0 }
    const inflow = round2(v.inflow)
    const outflow = round2(v.outflow)
    const net = round2(inflow - outflow)
    out.push({
      month: m, inflow, outflow, net, count: v.count,
      savingsRate: inflow > 0 ? round2((net / inflow) * 100) : null,
    })
  }
  return out
}

/** Percent change from `prev` to `cur`. Null when there is no base to compare against. */
export function pctChange(cur: number, prev: number): number | null {
  if (prev === 0) return null
  return round2(((cur - prev) / Math.abs(prev)) * 100)
}

export interface Totals { inflow: number; outflow: number; net: number; savingsRate: number | null; months: number }

export function totals(points: MonthPoint[]): Totals {
  const inflow = round2(points.reduce((s, p) => s + p.inflow, 0))
  const outflow = round2(points.reduce((s, p) => s + p.outflow, 0))
  const net = round2(inflow - outflow)
  return { inflow, outflow, net, months: points.length, savingsRate: inflow > 0 ? round2((net / inflow) * 100) : null }
}

export interface RatesOfChange {
  /** Last month vs the month before. */
  mom: { inflow: number | null; outflow: number | null; net: number | null }
  /** Average of the last 3 months vs the average of the 3 before. Null fields when there are fewer than 6 months. */
  q: { inflow: number | null; outflow: number | null; net: number | null }
  /** Last month vs the same month a year earlier, when both exist. */
  yoy: { inflow: number | null; outflow: number | null; net: number | null }
}

export function ratesOfChange(series: MonthPoint[]): RatesOfChange {
  const n = series.length
  const last = series[n - 1]
  const prev = series[n - 2]
  const avg = (ps: MonthPoint[], k: 'inflow' | 'outflow' | 'net') => ps.reduce((s, p) => s + p[k], 0) / ps.length
  const recent = series.slice(-3)
  const before = series.slice(-6, -3)
  const yearAgo = last ? series.find(p => p.month === addMonths(last.month, -12)) : undefined
  const pick = (a?: { inflow: number; outflow: number; net: number }, b?: { inflow: number; outflow: number; net: number }) => ({
    inflow: a && b ? pctChange(a.inflow, b.inflow) : null,
    outflow: a && b ? pctChange(a.outflow, b.outflow) : null,
    net: a && b ? pctChange(a.net, b.net) : null,
  })
  const qa = before.length === 3 ? { inflow: avg(recent, 'inflow'), outflow: avg(recent, 'outflow'), net: avg(recent, 'net') } : undefined
  const qb = before.length === 3 ? { inflow: avg(before, 'inflow'), outflow: avg(before, 'outflow'), net: avg(before, 'net') } : undefined
  return { mom: pick(last, prev), q: pick(qa, qb), yoy: pick(last, yearAgo) }
}

/**
 * Money-out categories over [from, to] (inclusive months), largest first, with the
 * same-length period before it for comparison. Income categories are left out.
 */
export function spendByCategory(rows: LedgerLike[], from: string, to: string): CategoryTotal[] {
  const len = monthsBetween(from, to) + 1
  const prevFrom = addMonths(from, -len)
  const prevTo = addMonths(from, -1)
  const map = new Map<string, CategoryTotal>()
  for (const r of rows) {
    const a = r.amount ?? 0
    if (a >= 0) continue
    const m = monthOf(r.entry_date)
    const cat = r.category?.trim() || 'Uncategorized'
    const cur = map.get(cat) ?? { category: cat, total: 0, previous: 0 }
    if (m >= from && m <= to) cur.total += -a
    else if (m >= prevFrom && m <= prevTo) cur.previous += -a
    else continue
    map.set(cat, cur)
  }
  return [...map.values()]
    .map(c => ({ ...c, total: round2(c.total), previous: round2(c.previous) }))
    .filter(c => c.total > 0)
    .sort((a, b) => b.total - a.total)
}

/** Categories that are loan repayments rather than spending (card statement payments are not: they pay for spending). */
const LOAN_PAYMENT = /student loan|installment|affirm|\bloan\b|mortgage|auto loan/i

export function isLoanPayment(category: string | null | undefined): boolean {
  return !!category && LOAN_PAYMENT.test(category)
}

/**
 * Card statement payments. When card spending is also itemized by category (travel,
 * dining...), counting the payment too counts the same money out twice.
 */
export function isCardPayment(category: string | null | undefined): boolean {
  return !!category && /card payment/i.test(category)
}

export interface DebtToIncome {
  /** Average monthly money in over the months used. */
  monthlyIncome: number
  /** Required minimum payments on active debts / monthly income, percent. The figure lenders use. */
  minimumsDti: number | null
  /** Loan repayments actually recorded in the ledger / monthly income, percent. */
  paidDti: number | null
  monthlyLoanPayments: number
  monthsUsed: number
}

/**
 * Debt-to-income over the last `window` months of the series. Income is whatever the
 * ledger records as money in (take-home, not gross), so this reads a bit higher than a
 * lender's gross-income figure.
 */
export function debtToIncome(rows: LedgerLike[], series: MonthPoint[], monthlyMinimums: number, window = 3): DebtToIncome {
  const used = series.slice(-window)
  const months = new Set(used.map(p => p.month))
  const income = used.length ? used.reduce((s, p) => s + p.inflow, 0) / used.length : 0
  const loan = used.length
    ? rows.filter(r => (r.amount ?? 0) < 0 && isLoanPayment(r.category) && months.has(monthOf(r.entry_date)))
      .reduce((s, r) => s - (r.amount ?? 0), 0) / used.length
    : 0
  return {
    monthlyIncome: round2(income),
    monthlyLoanPayments: round2(loan),
    minimumsDti: income > 0 ? round2((monthlyMinimums / income) * 100) : null,
    paidDti: income > 0 ? round2((loan / income) * 100) : null,
    monthsUsed: used.length,
  }
}

export type Grade = 'good' | 'ok' | 'bad' | 'unknown'

/** Thresholds follow common rules of thumb: save 20%+, DTI under 36% (lenders), card use under 30%, FICO 670+ is "good". */
export function gradeSavingsRate(r: number | null): Grade {
  if (r == null) return 'unknown'
  return r >= 20 ? 'good' : r >= 0 ? 'ok' : 'bad'
}
export function gradeDti(r: number | null): Grade {
  if (r == null) return 'unknown'
  return r <= 20 ? 'good' : r <= 36 ? 'ok' : 'bad'
}
export function gradeUtilization(r: number | null): Grade {
  if (r == null) return 'unknown'
  return r <= 10 ? 'good' : r <= 30 ? 'ok' : 'bad'
}
export function gradeCreditScore(s: number | null): Grade {
  if (s == null) return 'unknown'
  return s >= 740 ? 'good' : s >= 670 ? 'ok' : 'bad'
}
/** Spending trend: money out growing faster than 10% (3-mo vs prior 3-mo) is a warning, shrinking is good. */
export function gradeSpendTrend(pct: number | null): Grade {
  if (pct == null) return 'unknown'
  return pct <= 0 ? 'good' : pct <= 10 ? 'ok' : 'bad'
}
