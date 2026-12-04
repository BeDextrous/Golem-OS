'use client'
import { useMemo } from 'react'
import { Card } from '@/components/ui'
import { monthsToPayoff, plannerStats, spendingByCategory, summarizeMonths, type FlowRow } from '@/lib/cashflow'

const usd0 = (n: number) => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const monthLabel = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1] ?? m} ${m.slice(2, 4)}`

function Tile({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: 'good' | 'bad' }) {
  const color = tone === 'good' ? 'text-emerald-600 dark:text-emerald-400' : tone === 'bad' ? 'text-red-500' : 'text-stone-900 dark:text-stone-50'
  return (
    <Card padding="sm">
      <p className="text-[11px] uppercase tracking-wider text-muted">{label}</p>
      <p className={`text-xl font-semibold tabular-nums mt-1 ${color}`}>{value}</p>
      {sub && <p className="text-xs text-muted mt-0.5">{sub}</p>}
    </Card>
  )
}

export function CashflowDashboard({ rows, totalDebt }: { rows: FlowRow[]; totalDebt: number }) {
  const months = useMemo(() => summarizeMonths(rows), [rows])
  const stats = useMemo(() => plannerStats(months), [months])
  const categories = useMemo(() => spendingByCategory(rows, months.filter(m => m.complete).map(m => m.month)), [rows, months])

  if (months.length === 0) return null

  const maxBar = Math.max(1, ...months.flatMap(m => [m.income, m.spending]))
  const catMax = Math.max(1, categories[0]?.total ?? 1)
  const catTotal = categories.reduce((s, c) => s + c.total, 0)
  const payoff = monthsToPayoff(totalDebt, stats.avgNet)

  const W = 640, H = 200, padL = 8, padB = 22
  const slot = (W - padL) / months.length
  const bw = Math.min(26, slot / 2 - 4)

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Tile label="Avg income / mo" value={usd0(stats.avgIncome)} sub={`${stats.months} full months`} />
        <Tile label="Avg spending / mo" value={usd0(stats.avgSpending)} />
        <Tile label="Avg surplus / mo" value={usd0(stats.avgNet)} tone={stats.avgNet >= 0 ? 'good' : 'bad'}
          sub={stats.savingsRate == null ? undefined : `${stats.savingsRate.toFixed(0)}% of income`} />
        <Tile label="Debt-free pace" value={totalDebt <= 0 ? 'Debt free' : payoff == null ? 'No surplus' : `${payoff} mo`}
          sub={totalDebt > 0 ? `${usd0(totalDebt)} at avg surplus, no interest` : undefined} />
      </div>

      <Card>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-50">Income vs spending</h2>
          <div className="flex gap-3 text-xs text-muted">
            <span className="flex items-center gap-1"><i className="inline-block w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Income</span>
            <span className="flex items-center gap-1"><i className="inline-block w-2.5 h-2.5 rounded-sm bg-rose-400" /> Spending</span>
          </div>
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Monthly income versus spending">
          {months.map((m, i) => {
            const cx = padL + slot * i + slot / 2
            const ih = ((H - padB - 8) * m.income) / maxBar
            const sh = ((H - padB - 8) * m.spending) / maxBar
            return (
              <g key={m.month}>
                <rect x={cx - bw - 1} y={H - padB - ih} width={bw} height={ih} rx={2} className="fill-emerald-500"><title>{`${monthLabel(m.month)} income ${usd0(m.income)}`}</title></rect>
                <rect x={cx + 1} y={H - padB - sh} width={bw} height={sh} rx={2} className="fill-rose-400"><title>{`${monthLabel(m.month)} spending ${usd0(m.spending)}`}</title></rect>
                <text x={cx} y={H - 6} textAnchor="middle" className="fill-stone-500 text-[11px]">{monthLabel(m.month)}</text>
              </g>
            )
          })}
        </svg>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
          {months.map(m => (
            <span key={m.month} className="tabular-nums">
              {monthLabel(m.month)}: <b className={m.net >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}>{usd0(m.net)}</b>{m.complete ? '' : ' (partial)'}
            </span>
          ))}
        </div>
      </Card>

      <Card>
        <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-50 mb-3">Where the money goes <span className="text-muted font-normal">(full months, {usd0(catTotal)})</span></h2>
        <div className="space-y-2">
          {categories.map(c => (
            <div key={c.category} className="flex items-center gap-3 text-xs">
              <span className="w-44 shrink-0 truncate text-stone-700 dark:text-stone-300">{c.category}</span>
              <div className="flex-1 h-2 rounded bg-stone-100 dark:bg-stone-800 overflow-hidden">
                <div className="h-full bg-rose-400" style={{ width: `${(c.total / catMax) * 100}%` }} />
              </div>
              <span className="w-24 text-right tabular-nums text-stone-700 dark:text-stone-300">{usd0(c.total)}</span>
              <span className="w-10 text-right tabular-nums text-muted">{catTotal ? Math.round((c.total / catTotal) * 100) : 0}%</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
