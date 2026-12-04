// Pure summary math for the debt tracker. Kept out of the view so it can be tested.

export interface DebtLike {
  name?: string
  lender?: string | null
  balance: number
  apr: number | null
  min_payment: number | null
  credit_limit: number | null
  kind: string
  status: string
}

export interface DebtSummary {
  /** Total owed across active debts. */
  total: number
  /** Sum of minimum monthly payments on active debts. */
  monthlyMinimum: number
  /** Estimated interest per month: balance x APR / 12, summed. Debts with no APR count as 0. */
  monthlyInterest: number
  /** Balance-weighted average APR over debts that have one, in percent. Null if none do. */
  weightedApr: number | null
  /** Card balance over card limit, in percent. Null if no card has a limit. */
  cardUtilization: number | null
  activeCount: number
}

const round2 = (n: number) => Math.round(n * 100) / 100

export function isActive(d: Pick<DebtLike, 'status'>): boolean {
  return d.status === 'active'
}

export function monthlyInterest(d: Pick<DebtLike, 'balance' | 'apr'>): number {
  return d.apr == null ? 0 : round2((d.balance * d.apr) / 100 / 12)
}

export function summarizeDebts(debts: DebtLike[]): DebtSummary {
  const active = debts.filter(isActive)

  const total = active.reduce((s, d) => s + d.balance, 0)
  const monthlyMinimum = active.reduce((s, d) => s + (d.min_payment ?? 0), 0)
  const interest = active.reduce((s, d) => s + monthlyInterest(d), 0)

  const withApr = active.filter(d => d.apr != null && d.balance > 0)
  const aprBase = withApr.reduce((s, d) => s + d.balance, 0)
  const weightedApr = aprBase > 0
    ? round2(withApr.reduce((s, d) => s + d.balance * (d.apr as number), 0) / aprBase)
    : null

  const limited = active.filter(d => d.kind === 'credit_card' && d.credit_limit != null && d.credit_limit > 0)
  const limit = limited.reduce((s, d) => s + (d.credit_limit as number), 0)
  const used = limited.reduce((s, d) => s + d.balance, 0)
  const cardUtilization = limit > 0 ? round2((used / limit) * 100) : null

  return {
    total: round2(total),
    monthlyMinimum: round2(monthlyMinimum),
    monthlyInterest: round2(interest),
    weightedApr,
    cardUtilization,
    activeCount: active.length,
  }
}

export const KIND_LABEL: Record<string, string> = {
  credit_card: 'Credit cards',
  fixed_loan: 'Fixed loans',
  student_loan: 'Student loans',
  other: 'Other',
}

export const KIND_ORDER = ['credit_card', 'fixed_loan', 'student_loan', 'other'] as const

/**
 * Which student-loan group a debt belongs to, so whole groups can be left out of the
 * totals (e.g. federal loans with no payment due, or a private refi). Null for other debts.
 * Groups by servicer: names or lenders mentioning Aidvantage / Dept of Ed are "Federal (Aidvantage)",
 * SoFi is "SoFi", anything else uses its lender or name.
 */
export function studentLoanGroup(d: Pick<DebtLike, 'kind' | 'name' | 'lender'>): string | null {
  if (d.kind !== 'student_loan') return null
  const text = `${d.name ?? ''} ${d.lender ?? ''}`
  if (/aidvantage|dept\.? of ed|department of education|federal/i.test(text)) return 'Federal (Aidvantage)'
  if (/sofi/i.test(text)) return 'SoFi'
  return d.lender?.trim() || d.name?.trim() || 'Student loan'
}

/** Words that tie a ledger payment category to a student-loan group ("Student loan (SoFi)" -> SoFi). */
export function ledgerMatchesGroup(category: string | null | undefined, group: string): boolean {
  if (!category || !/student loan|loan/i.test(category)) return false
  if (group === 'Federal (Aidvantage)') return /aidvantage|federal|dept\.? of ed/i.test(category)
  return category.toLowerCase().includes(group.toLowerCase())
}
