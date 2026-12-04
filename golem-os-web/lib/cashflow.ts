// Pure cash-flow math for the Life > Finances dashboard. Positive amount = income, negative = spending.

export interface FlowRow {
  entry_date: string
  amount: number
  category: string | null
}

export interface MonthFlow {
  month: string // YYYY-MM
  income: number
  spending: number // positive number
  net: number
  /** Both income and spending are recorded, so the month is comparable with others. */
  complete: boolean
}

export interface CategoryTotal {
  category: string
  total: number // positive number
}

const round2 = (n: number) => Math.round(n * 100) / 100
export const UNCATEGORIZED = 'Uncategorized'

export function monthOf(date: string): string {
  return date.slice(0, 7)
}

export function summarizeMonths(rows: FlowRow[]): MonthFlow[] {
  const map = new Map<string, { income: number; spending: number }>()
  for (const r of rows) {
    const m = monthOf(r.entry_date)
    if (!/^\d{4}-\d{2}$/.test(m)) continue
    const cur = map.get(m) ?? { income: 0, spending: 0 }
    if (r.amount >= 0) cur.income += r.amount
    else cur.spending += -r.amount
    map.set(m, cur)
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, v]) => ({
      month,
      income: round2(v.income),
      spending: round2(v.spending),
      net: round2(v.income - v.spending),
      complete: v.income > 0 && v.spending > 0,
    }))
}

/** Spending by category (expenses only), largest first. */
export function spendingByCategory(rows: FlowRow[], months?: string[]): CategoryTotal[] {
  const set = months ? new Set(months) : null
  const map = new Map<string, number>()
  for (const r of rows) {
    if (r.amount >= 0) continue
    if (set && !set.has(monthOf(r.entry_date))) continue
    const c = r.category?.trim() || UNCATEGORIZED
    map.set(c, (map.get(c) ?? 0) + -r.amount)
  }
  return [...map.entries()]
    .map(([category, total]) => ({ category, total: round2(total) }))
    .sort((a, b) => b.total - a.total)
}

export interface PlannerStats {
  months: number
  avgIncome: number
  avgSpending: number
  avgNet: number
  /** Net over income, percent. Null with no income. */
  savingsRate: number | null
}

/** Averages over complete months only, so a half-recorded month does not skew them. */
export function plannerStats(months: MonthFlow[]): PlannerStats {
  const full = months.filter(m => m.complete)
  const n = full.length
  if (n === 0) return { months: 0, avgIncome: 0, avgSpending: 0, avgNet: 0, savingsRate: null }
  const avgIncome = full.reduce((s, m) => s + m.income, 0) / n
  const avgSpending = full.reduce((s, m) => s + m.spending, 0) / n
  const avgNet = avgIncome - avgSpending
  return {
    months: n,
    avgIncome: round2(avgIncome),
    avgSpending: round2(avgSpending),
    avgNet: round2(avgNet),
    savingsRate: avgIncome > 0 ? round2((avgNet / avgIncome) * 100) : null,
  }
}

/** Months to clear `debt` at `surplus` per month, ignoring interest. Null if there is no surplus. */
export function monthsToPayoff(debt: number, surplus: number): number | null {
  if (debt <= 0) return 0
  if (surplus <= 0) return null
  return Math.ceil(debt / surplus)
}
