'use client'
import { useMemo, useState } from 'react'
import Link from 'next/link'
import { cn, thisMonthStr } from '@/lib/utils'
import { ledgerMatchesGroup, studentLoanGroup, summarizeDebts } from '@/lib/debt-math'
import { useLocalStorage } from '@/lib/use-local-storage'
import {
  debtToIncome, gradeCreditScore, isCardPayment, gradeDti, gradeSavingsRate, gradeSpendTrend, gradeUtilization,
  monthLabel, monthOf, monthlySeries, monthsBetween, pctChange, ratesOfChange, spendByCategory, totals,
  type CategoryTotal, type Grade, type LedgerLike,
} from '@/lib/finance-math'
import type { ClientRow, CreditScoreRow, DebtRow, FinanceRow, InvoiceRow } from '@/types/entities'
import { MoneyFlowChart, SERIES_VARS } from './money-flow-chart'
import {
  CategoryBars, CreditScorePanel, Delta, HealthPanel, KpiTile, MonthTable, Panel, RatesPanel, pct, usd,
  type HealthCheck,
} from './dashboard-parts'

const RANGES = [
  { key: '6', label: '6M', months: 6 },
  { key: '12', label: '12M', months: 12 },
  { key: '24', label: '24M', months: 24 },
  { key: 'all', label: 'All', months: Infinity },
] as const
type RangeKey = typeof RANGES[number]['key']

export interface FinanceDashboardProps {
  items: FinanceRow[]
  pillar: 'life' | 'dextrous'
  debts?: DebtRow[]
  creditScores: { rows: CreditScoreRow[]; available: boolean }
  invoices?: InvoiceRow[]
  clients?: Pick<ClientRow, 'id' | 'name'>[]
}

/** Income categories over a window, same shape as spending so CategoryBars can show both. */
function incomeByCategory(rows: LedgerLike[], from: string, to: string): CategoryTotal[] {
  const flipped = rows.map(r => ({ ...r, amount: -(r.amount ?? 0) }))
  return spendByCategory(flipped, from, to)
}

export function FinanceDashboard({ items, pillar, debts = [], creditScores, invoices = [], clients = [] }: FinanceDashboardProps) {
  const [range, setRange] = useState<RangeKey>('12')
  // Card statement payments double-count spending that is already itemized by category,
  // so they're left out of the totals unless switched back on.
  const [countCards, setCountCards] = useState(false)
  const cardTotal = useMemo(() => items.filter(i => isCardPayment(i.category)).reduce((s, i) => s - (i.amount ?? 0), 0), [items])
  const ledger = useMemo(() => (countCards ? items : items.filter(i => !isCardPayment(i.category))), [items, countCards])
  const isBiz = pillar === 'dextrous'
  const inLabel = isBiz ? 'Revenue' : 'Money in'
  const outLabel = isBiz ? 'Expenses' : 'Money out'

  const full = useMemo(() => monthlySeries(ledger), [ledger])
  const months = RANGES.find(r => r.key === range)!.months
  const win = useMemo(() => (Number.isFinite(months) ? full.slice(-months) : full), [full, months])
  const prevWin = useMemo(() => (Number.isFinite(months) ? full.slice(-months * 2, -months) : []), [full, months])

  const t = totals(win)
  const tp = prevWin.length === win.length ? totals(prevWin) : null
  const roc = useMemo(() => ratesOfChange(full), [full])
  const from = win[0]?.month
  const to = win[win.length - 1]?.month

  const spend = useMemo(() => (from && to ? spendByCategory(ledger, from, to) : []), [ledger, from, to])
  const income = useMemo(() => (from && to ? incomeByCategory(ledger, from, to) : []), [ledger, from, to])

  // Student-loan groups the viewer can leave out of debt totals and DTI (remembered per browser).
  const [excludedRaw, setExcludedRaw] = useLocalStorage('finances:excluded-loan-groups')
  const excluded = useMemo(() => {
    try { const v = JSON.parse(excludedRaw ?? '[]'); return new Set<string>(Array.isArray(v) ? v : []) } catch { return new Set<string>() }
  }, [excludedRaw])
  const loanGroups = useMemo(() => {
    const m = new Map<string, { balance: number; min: number }>()
    debts.filter(d => d.status === 'active').forEach(d => {
      const g = studentLoanGroup(d)
      if (!g) return
      const cur = m.get(g) ?? { balance: 0, min: 0 }
      m.set(g, { balance: cur.balance + d.balance, min: cur.min + (d.min_payment ?? 0) })
    })
    return [...m.entries()].sort((a, b) => b[1].balance - a[1].balance)
  }, [debts])
  const toggleGroup = (g: string) => {
    const next = new Set(excluded)
    if (next.has(g)) next.delete(g)
    else next.add(g)
    setExcludedRaw(JSON.stringify([...next]))
  }
  const countedDebts = useMemo(() => debts.filter(d => { const g = studentLoanGroup(d); return !g || !excluded.has(g) }), [debts, excluded])
  const dtiLedger = useMemo(
    () => (excluded.size ? ledger.filter(r => ![...excluded].some(g => ledgerMatchesGroup(r.category, g))) : ledger),
    [ledger, excluded],
  )
  const debtSummary = useMemo(() => summarizeDebts(countedDebts), [countedDebts])
  const dti = useMemo(() => debtToIncome(dtiLedger, full, debtSummary.monthlyMinimum), [dtiLedger, full, debtSummary.monthlyMinimum])
  const latestScore = creditScores.rows[creditScores.rows.length - 1]?.score ?? null

  // ── Dextrous: invoices ───────────────────────────────────────────────────────
  const inv = useMemo(() => {
    if (!isBiz || !from || !to) return null
    const name = new Map(clients.map(c => [c.id, c.name]))
    const paid = invoices.filter(i => i.status === 'Paid')
    const paidInWin = paid.filter(i => { const m = monthOf(i.paid_date ?? i.issued_date); return m >= from && m <= to })
    const collected = paidInWin.reduce((s, i) => s + i.amount, 0)
    const open = invoices.filter(i => i.status !== 'Paid' && i.status !== 'Void')
    const openByStatus = new Map<string, { n: number; sum: number }>()
    open.forEach(i => {
      const k = i.status ?? 'Unknown'
      const cur = openByStatus.get(k) ?? { n: 0, sum: 0 }
      openByStatus.set(k, { n: cur.n + 1, sum: cur.sum + i.amount })
    })
    const days = paid
      .filter(i => i.issued_date && i.paid_date)
      .map(i => (Date.parse(i.paid_date!) - Date.parse(i.issued_date!)) / 86_400_000)
      .filter(d => d >= 0)
    const byClient = new Map<string, number>()
    paidInWin.forEach(i => {
      const k = (i.client_id != null && name.get(i.client_id)) || 'No client'
      byClient.set(k, (byClient.get(k) ?? 0) + i.amount)
    })
    // Paid invoices dated after the ledger's last month: money the ledger hasn't caught up with.
    const lastLedger = full[full.length - 1]?.month ?? ''
    const unlogged = paid.filter(i => monthOf(i.paid_date ?? i.issued_date) > lastLedger)
    const clientRows = [...byClient.entries()].map(([category, total]) => ({ category, total, previous: 0 })).sort((a, b) => b.total - a.total)
    return {
      collected,
      count: paidInWin.length,
      openByStatus: [...openByStatus.entries()],
      openTotal: open.reduce((s, i) => s + i.amount, 0),
      avgDays: days.length ? days.reduce((s, d) => s + d, 0) / days.length : null,
      clientRows,
      unloggedTotal: unlogged.reduce((s, i) => s + i.amount, 0),
      unloggedCount: unlogged.length,
      topShare: collected > 0 && clientRows[0] ? (clientRows[0].total / collected) * 100 : null,
    }
  }, [isBiz, invoices, clients, from, to, full])

  if (full.length === 0) {
    return <Panel title="Dashboard"><p className="text-sm text-muted">No entries yet. Add one to start the dashboard.</p></Panel>
  }

  const lastMonth = full[full.length - 1].month
  const behind = monthsBetween(lastMonth, thisMonthStr())
  const avg = (n: number) => (win.length ? n / win.length : 0)
  const recent6 = full.slice(-6)
  const zeroRevenueMonths = recent6.filter(p => p.inflow === 0).length

  // ── Health checks ────────────────────────────────────────────────────────────
  const checks: HealthCheck[] = isBiz
    ? [
        {
          label: 'Profit margin',
          value: t.outflow > 0 ? pct(t.savingsRate) : '—',
          grade: t.outflow > 0 ? gradeSavingsRate(t.savingsRate) : 'unknown',
          note: t.outflow > 0 ? 'Net as a share of revenue. 20%+ is healthy.' : 'No business expenses are logged, so margin can’t be measured yet.',
        },
        {
          label: 'Revenue trend',
          value: roc.q.inflow == null ? '—' : `${roc.q.inflow > 0 ? '+' : ''}${roc.q.inflow.toFixed(0)}%`,
          grade: roc.q.inflow == null ? 'unknown' : gradeSpendTrend(-roc.q.inflow),
          note: 'Last 3 months vs the 3 before.',
        },
        {
          label: 'Months with no revenue',
          value: `${zeroRevenueMonths} of ${recent6.length}`,
          grade: (zeroRevenueMonths === 0 ? 'good' : zeroRevenueMonths <= 2 ? 'ok' : 'bad') as Grade,
          note: 'In the last 6 months with data.',
        },
        {
          label: 'Client concentration',
          value: pct(inv?.topShare ?? null),
          grade: (inv?.topShare == null ? 'unknown' : inv.topShare <= 50 ? 'good' : inv.topShare <= 75 ? 'ok' : 'bad') as Grade,
          note: 'Top client’s share of paid invoices in this range.',
        },
        {
          label: 'Business credit score',
          value: latestScore == null ? '—' : String(latestScore),
          grade: 'unknown',
          note: latestScore == null ? 'Not logged. Add one below if you track it (D&B, Experian Business).' : 'Logged by hand.',
        },
      ]
    : [
        {
          label: 'Savings rate',
          value: pct(t.savingsRate),
          grade: gradeSavingsRate(t.savingsRate),
          note: 'Share of money in that you kept over this range. 20%+ is healthy.',
        },
        {
          label: 'Debt-to-income',
          value: pct(dti.minimumsDti),
          grade: gradeDti(dti.minimumsDti),
          note: `Required minimums (${usd(debtSummary.monthlyMinimum)}/mo) over average monthly income. Lenders want under 36%.`,
        },
        {
          label: 'Card utilization',
          value: pct(debtSummary.cardUtilization),
          grade: gradeUtilization(debtSummary.cardUtilization),
          note: 'Active card balances over their limits. Under 30% helps your score; under 10% is best.',
        },
        {
          label: 'Spending trend',
          value: roc.q.outflow == null ? '—' : `${roc.q.outflow > 0 ? '+' : ''}${roc.q.outflow.toFixed(0)}%`,
          grade: gradeSpendTrend(roc.q.outflow),
          note: 'Money out, last 3 months vs the 3 before.',
        },
        {
          label: 'Credit score',
          value: latestScore == null ? '—' : String(latestScore),
          grade: gradeCreditScore(latestScore),
          note: latestScore == null ? 'Not logged yet. Add a reading below.' : '740+ is very good, 670+ is good.',
        },
      ]

  return (
    <div className={cn('space-y-4', SERIES_VARS)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Date range" className="inline-flex rounded-lg border border-stone-200 dark:border-stone-800 p-0.5 bg-white dark:bg-stone-900">
          {RANGES.map(r => (
            <button
              key={r.key}
              onClick={() => setRange(r.key)}
              aria-pressed={range === r.key}
              className={cn('px-3 py-1 text-xs font-medium rounded-md transition-colors',
                range === r.key ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900' : 'text-muted hover:text-stone-900 dark:hover:text-stone-100')}
            >
              {r.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted">
          {cardTotal > 0 && (
            <label className="inline-flex items-center gap-1.5 mr-3 cursor-pointer" title="Card spending is already itemized by category, so card payments would count it twice">
              <input type="checkbox" checked={countCards} onChange={e => setCountCards(e.target.checked)} className="accent-stone-700" />
              Count card payments as spending
            </label>
          )}
          {from && to ? `${monthLabel(from)} to ${monthLabel(to)}` : ''}
          {behind > 1 && <span className="text-amber-700 dark:text-amber-400"> · nothing logged since {monthLabel(lastMonth)}</span>}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiTile label={inLabel} value={usd(t.inflow)} sub={`${usd(avg(t.inflow))}/mo avg`} delta={tp && <Delta value={pctChange(t.inflow, tp.inflow)} goodWhenUp />} />
        <KpiTile
          label={outLabel}
          value={usd(t.outflow)}
          sub={isBiz && t.outflow === 0 ? 'none logged' : `${usd(avg(t.outflow))}/mo avg`}
          delta={tp && <Delta value={pctChange(t.outflow, tp.outflow)} goodWhenUp={false} />}
        />
        <KpiTile label="Net" value={usd(t.net)} sub={`${usd(avg(t.net))}/mo avg`} delta={tp && <Delta value={pctChange(t.net, tp.net)} goodWhenUp />} />
        <KpiTile
          label={isBiz ? 'Margin' : 'Savings rate'}
          value={isBiz && t.outflow === 0 ? '—' : pct(t.savingsRate)}
          sub={tp ? `was ${pct(tp.savingsRate)}` : 'net ÷ money in'}
        />
      </div>
      {tp && <p className="text-xs text-muted -mt-2">Arrows compare with the {win.length} months before this range.</p>}

      <Panel title="Month by month chart" className="pt-3">
        <MoneyFlowChart series={win} inLabel={inLabel} outLabel={outLabel} />
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="lg:self-start"><HealthPanel checks={checks} /></div>
        <div className="space-y-4">
          <RatesPanel roc={roc} inLabel={inLabel} outLabel={outLabel} />
          {!isBiz && (
            <Panel title="Debt" action={<Link href="/life/debts" className="text-xs text-muted hover:text-stone-900 dark:hover:text-stone-100">Debt tracker →</Link>}>
              {loanGroups.length > 0 && (
                <div className="mb-3 pb-3 border-b border-stone-100 dark:border-stone-800">
                  <p className="text-xs text-muted mb-1.5">Student loans counted</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {loanGroups.map(([g, v]) => (
                      <label key={g} className="inline-flex items-center gap-1.5 text-sm text-stone-900 dark:text-stone-100 cursor-pointer">
                        <input type="checkbox" checked={!excluded.has(g)} onChange={() => toggleGroup(g)} className="accent-stone-700" />
                        {g} <span className="text-xs text-muted tabular-nums">{usd(v.balance)}{v.min > 0 ? ` · ${usd(v.min)}/mo` : ' · no payment set'}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                <div><dt className="text-xs text-muted">Total owed{excluded.size > 0 && loanGroups.some(([g]) => excluded.has(g)) ? ' (some loans left out)' : ''}</dt><dd className="font-semibold tabular-nums text-stone-900 dark:text-stone-100">{usd(debtSummary.total)}</dd></div>
                <div><dt className="text-xs text-muted">Minimums / mo</dt><dd className="font-semibold tabular-nums text-stone-900 dark:text-stone-100">{usd(debtSummary.monthlyMinimum)}</dd></div>
                <div><dt className="text-xs text-muted">Debt-to-income (minimums)</dt><dd className="font-semibold tabular-nums text-stone-900 dark:text-stone-100">{pct(dti.minimumsDti, 1)}</dd></div>
                <div><dt className="text-xs text-muted">Loan payments made / income</dt><dd className="font-semibold tabular-nums text-stone-900 dark:text-stone-100">{pct(dti.paidDti, 1)}</dd></div>
                <div><dt className="text-xs text-muted">Interest / mo (est.)</dt><dd className="font-semibold tabular-nums text-stone-900 dark:text-stone-100">{usd(debtSummary.monthlyInterest)}</dd></div>
                <div><dt className="text-xs text-muted">Avg monthly income used</dt><dd className="font-semibold tabular-nums text-stone-900 dark:text-stone-100">{usd(dti.monthlyIncome)}</dd></div>
              </dl>
              <p className="text-xs text-muted mt-3">
                Income is the average of the last {dti.monthsUsed} months with data, from what the ledger records (take-home, not gross),
                so this reads higher than a lender&apos;s figure. Card statement payments aren&apos;t counted as loan payments.
              </p>
            </Panel>
          )}
          {isBiz && inv && (
            <Panel title="Invoices" action={<Link href="/dextrous/invoices" className="text-xs text-muted hover:text-stone-900 dark:hover:text-stone-100">All invoices →</Link>}>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                <div><dt className="text-xs text-muted">Collected in range</dt><dd className="font-semibold tabular-nums text-stone-900 dark:text-stone-100">{usd(inv.collected)} <span className="text-xs font-normal text-muted">· {inv.count} paid</span></dd></div>
                <div><dt className="text-xs text-muted">Not yet paid</dt><dd className="font-semibold tabular-nums text-stone-900 dark:text-stone-100">{usd(inv.openTotal)}</dd></div>
                <div><dt className="text-xs text-muted">Avg days to get paid</dt><dd className="font-semibold tabular-nums text-stone-900 dark:text-stone-100">{inv.avgDays == null ? '—' : Math.round(inv.avgDays)}</dd></div>
                <div><dt className="text-xs text-muted">Revenue run-rate (12 mo)</dt><dd className="font-semibold tabular-nums text-stone-900 dark:text-stone-100">{usd(totals(full.slice(-12)).inflow)}</dd></div>
              </dl>
              {inv.unloggedCount > 0 && (
                <p className="text-xs text-amber-700 dark:text-amber-400 mt-3">
                  {inv.unloggedCount} paid invoice{inv.unloggedCount === 1 ? '' : 's'} ({usd(inv.unloggedTotal)}) dated after {monthLabel(full[full.length - 1].month)} {inv.unloggedCount === 1 ? 'isn’t' : 'aren’t'} in the ledger yet, so revenue above is understated.
                </p>
              )}
              {inv.openByStatus.length > 0 && (
                <p className="text-xs text-muted mt-3">
                  Unpaid by status: {inv.openByStatus.map(([s, v]) => `${s} ${v.n} (${usd(v.sum)})`).join(', ')}.
                </p>
              )}
            </Panel>
          )}
          <CreditScorePanel
            pillar={pillar}
            initial={creditScores.rows}
            available={creditScores.available}
            label={isBiz ? 'Business credit score' : 'Credit score'}
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {isBiz ? (
          <>
            <CategoryBars title="Revenue by client (paid invoices)" rows={inv?.clientRows ?? []} goodWhenUp empty="No paid invoices in this range." />
            <CategoryBars title="Revenue by category" rows={income} goodWhenUp empty="No revenue in this range." />
          </>
        ) : (
          <>
            <CategoryBars title="Where money goes" rows={spend} empty="No spending in this range." />
            <CategoryBars title="Where money comes from" rows={income} goodWhenUp empty="No income in this range." />
          </>
        )}
      </div>

      <MonthTable series={win} inLabel={inLabel} outLabel={outLabel} />
    </div>
  )
}
