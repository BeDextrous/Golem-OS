'use client'
import { useState } from 'react'
import { ArrowDownRight, ArrowUpRight, CheckCircle2, AlertTriangle, XCircle, HelpCircle, Minus } from 'lucide-react'
import toast from 'react-hot-toast'
import { createRow } from '@/app/actions/crud'
import { Button, Input } from '@/components/ui'
import { cn, todayStr } from '@/lib/utils'
import { gradeCreditScore, monthLabel, type CategoryTotal, type Grade, type MonthPoint, type RatesOfChange } from '@/lib/finance-math'
import type { CreditScoreRow } from '@/types/entities'

export const usd = (n: number | null | undefined, digits = 0) =>
  n == null ? '—' : `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`

export const pct = (n: number | null | undefined, digits = 0) => (n == null ? '—' : `${n.toFixed(digits)}%`)

export function Panel({ title, action, children, className }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg p-4', className)}>
      <div className="flex items-center justify-between mb-3 gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-muted">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

/**
 * A change badge. `goodWhenUp` says which direction is good news (spending up is bad),
 * so the arrow shows direction and the word says whether it's good.
 */
export function Delta({ value, goodWhenUp = true, suffix }: { value: number | null; goodWhenUp?: boolean; suffix?: string }) {
  if (value == null) return <span className="text-xs text-muted">—</span>
  const flat = Math.abs(value) < 0.5
  const good = flat ? null : (value > 0) === goodWhenUp
  const Icon = flat ? Minus : value > 0 ? ArrowUpRight : ArrowDownRight
  return (
    <span className={cn('inline-flex items-center gap-0.5 text-xs font-medium tabular-nums',
      good == null ? 'text-muted' : good ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400')}>
      <Icon size={12} aria-hidden />
      {value > 0 ? '+' : ''}{value.toFixed(0)}%{suffix ? ` ${suffix}` : ''}
    </span>
  )
}

export function KpiTile({ label, value, sub, delta }: { label: string; value: string; sub?: string; delta?: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg px-4 py-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="text-xl font-semibold tabular-nums text-stone-900 dark:text-stone-50 mt-0.5">{value}</p>
      <div className="flex items-center justify-between gap-2 mt-0.5 min-h-4">
        {sub && <p className="text-xs text-muted truncate">{sub}</p>}
        {delta}
      </div>
    </div>
  )
}

const GRADE: Record<Grade, { icon: typeof CheckCircle2; word: string; cls: string }> = {
  good:    { icon: CheckCircle2,  word: 'Healthy',    cls: 'text-emerald-700 dark:text-emerald-400' },
  ok:      { icon: AlertTriangle, word: 'Watch',      cls: 'text-amber-700 dark:text-amber-400' },
  bad:     { icon: XCircle,       word: 'Needs work', cls: 'text-red-600 dark:text-red-400' },
  unknown: { icon: HelpCircle,    word: 'No data',    cls: 'text-muted' },
}

export interface HealthCheck { label: string; value: string; grade: Grade; note: string }

export function HealthPanel({ checks }: { checks: HealthCheck[] }) {
  const scored = checks.filter(c => c.grade !== 'unknown')
  const good = scored.filter(c => c.grade === 'good').length
  return (
    <Panel title="Financial health" action={scored.length > 0 && <span className="text-xs text-muted">{good} of {scored.length} healthy</span>}>
      <ul className="divide-y divide-stone-100 dark:divide-stone-800">
        {checks.map(c => {
          const g = GRADE[c.grade]
          const Icon = g.icon
          return (
            <li key={c.label} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
              <Icon size={16} className={cn('mt-0.5 shrink-0', g.cls)} aria-hidden />
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-sm font-medium text-stone-900 dark:text-stone-100">{c.label}</p>
                  <p className="text-sm font-semibold tabular-nums text-stone-900 dark:text-stone-100">{c.value}</p>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs text-muted">{c.note}</p>
                  <p className={cn('text-xs font-medium shrink-0', g.cls)}>{g.word}</p>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

export function RatesPanel({ roc, inLabel = 'Money in', outLabel = 'Money out' }: { roc: RatesOfChange; inLabel?: string; outLabel?: string }) {
  const rows: { label: string; k: 'inflow' | 'outflow' | 'net'; up: boolean }[] = [
    { label: inLabel, k: 'inflow', up: true },
    { label: outLabel, k: 'outflow', up: false },
    { label: 'Net', k: 'net', up: true },
  ]
  return (
    <Panel title="Rates of change">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-muted">
            <th className="text-left font-normal pb-2" />
            <th className="text-right font-normal pb-2">vs last month</th>
            <th className="text-right font-normal pb-2">3 mo vs prior 3</th>
            <th className="text-right font-normal pb-2">vs a year ago</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.k} className="border-t border-stone-100 dark:border-stone-800">
              <td className="py-2 text-stone-900 dark:text-stone-100">{r.label}</td>
              <td className="py-2 text-right"><Delta value={roc.mom[r.k]} goodWhenUp={r.up} /></td>
              <td className="py-2 text-right"><Delta value={roc.q[r.k]} goodWhenUp={r.up} /></td>
              <td className="py-2 text-right"><Delta value={roc.yoy[r.k]} goodWhenUp={r.up} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-muted mt-2">Compares the latest month with data. Green is good news, so spending going down shows green.</p>
    </Panel>
  )
}

export function CategoryBars({ title, rows, goodWhenUp = false, empty }: { title: string; rows: CategoryTotal[]; goodWhenUp?: boolean; empty: string }) {
  const [showAll, setShowAll] = useState(false)
  const total = rows.reduce((s, r) => s + r.total, 0)
  const max = rows[0]?.total ?? 0
  const shown = showAll ? rows : rows.slice(0, 8)
  return (
    <Panel
      title={title}
      action={rows.length > 8 && (
        <button onClick={() => setShowAll(v => !v)} className="text-xs text-muted hover:text-stone-900 dark:hover:text-stone-100">
          {showAll ? 'Top 8' : `All ${rows.length}`}
        </button>
      )}
    >
      {rows.length === 0 ? <p className="text-sm text-muted">{empty}</p> : (
        <ul className="space-y-2.5">
          {shown.map(r => (
            <li key={r.category}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="truncate min-w-0 text-stone-900 dark:text-stone-100">{r.category}</span>
                <span className="flex items-baseline gap-2 shrink-0">
                  <span className="tabular-nums text-stone-900 dark:text-stone-100">{usd(r.total)}</span>
                  <span className="hidden sm:inline text-xs text-muted tabular-nums w-9 text-right">{total > 0 ? `${Math.round((r.total / total) * 100)}%` : ''}</span>
                  <span className="w-14 text-right">
                    {r.previous > 0
                      ? <Delta value={((r.total - r.previous) / r.previous) * 100} goodWhenUp={goodWhenUp} />
                      : <span className="text-xs text-muted">new</span>}
                  </span>
                </span>
              </div>
              <div className="h-1.5 mt-1 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                <div className={cn('h-full rounded-full', goodWhenUp ? 'bg-[var(--fin-in)]' : 'bg-[var(--fin-out)]')} style={{ width: `${max > 0 ? (r.total / max) * 100 : 0}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {rows.length > 0 && <p className="text-xs text-muted mt-3">Change is against the same number of months just before this range.</p>}
    </Panel>
  )
}

export function MonthTable({ series, inLabel = 'In', outLabel = 'Out' }: { series: MonthPoint[]; inLabel?: string; outLabel?: string }) {
  const rows = [...series].reverse()
  return (
    <Panel title="Month by month">
      <div className="overflow-x-auto -mx-4 px-4">
        <table className="w-full text-sm min-w-[480px]">
          <thead>
            <tr className="text-xs text-muted">
              <th className="text-left font-normal pb-2">Month</th>
              <th className="text-right font-normal pb-2">{inLabel}</th>
              <th className="text-right font-normal pb-2">{outLabel}</th>
              <th className="text-right font-normal pb-2">Net</th>
              <th className="text-right font-normal pb-2">Kept</th>
              <th className="text-right font-normal pb-2">Out vs prior</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {rows.map((p, i) => {
              const prior = rows[i + 1]
              const outChange = prior && prior.outflow > 0 ? ((p.outflow - prior.outflow) / prior.outflow) * 100 : null
              return (
                <tr key={p.month} className="border-t border-stone-100 dark:border-stone-800">
                  <td className="py-2 text-stone-900 dark:text-stone-100">{monthLabel(p.month)}{p.count === 0 && <span className="text-xs text-muted"> · nothing logged</span>}</td>
                  <td className="py-2 text-right text-stone-700 dark:text-stone-300">{usd(p.inflow)}</td>
                  <td className="py-2 text-right text-stone-700 dark:text-stone-300">{usd(p.outflow)}</td>
                  <td className={cn('py-2 text-right font-medium', p.net < 0 ? 'text-red-600 dark:text-red-400' : 'text-stone-900 dark:text-stone-100')}>{usd(p.net)}</td>
                  <td className="py-2 text-right text-stone-700 dark:text-stone-300">{pct(p.savingsRate)}</td>
                  <td className="py-2 text-right"><Delta value={outChange} goodWhenUp={false} /></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted mt-2">Kept is net as a share of money in (your savings rate that month).</p>
    </Panel>
  )
}

/** Hand-entered credit score readings: latest, change, a small trend line, and a quick add form. */
export function CreditScorePanel({
  pillar, initial, available, label = 'Credit score',
}: { pillar: string; initial: CreditScoreRow[]; available: boolean; label?: string }) {
  const [rows, setRows] = useState(initial)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ score: '', bureau: '', model: '', as_of: todayStr() })
  const [saving, setSaving] = useState(false)

  const latest = rows[rows.length - 1]
  const prev = rows[rows.length - 2]
  const grade = gradeCreditScore(latest?.score ?? null)

  async function save() {
    setSaving(true)
    const res = await createRow('credit_scores', {
      pillar, score: form.score, bureau: form.bureau || null, model: form.model || null, as_of: form.as_of || null, source: 'manual',
    })
    setSaving(false)
    if (!res.ok) { toast.error(res.error); return }
    setRows(r => [...r, res.data].sort((a, b) => a.as_of.localeCompare(b.as_of)))
    setAdding(false)
    setForm(f => ({ ...f, score: '' }))
    toast.success('Score saved')
  }

  // Sparkline over the readings, scaled to their own range.
  const pts = rows.slice(-12)
  const lo = Math.min(...pts.map(p => p.score)) - 10
  const hi = Math.max(...pts.map(p => p.score)) + 10
  const W = 160, H = 36
  const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${pts.length === 1 ? W / 2 : (i / (pts.length - 1)) * W},${H - ((p.score - lo) / (hi - lo)) * H}`).join(' ')

  return (
    <Panel
      title={label}
      action={available && !adding && <button onClick={() => setAdding(true)} className="text-xs text-muted hover:text-stone-900 dark:hover:text-stone-100">Add reading</button>}
    >
      {!available ? (
        <p className="text-sm text-muted">Credit scores need the <code className="text-xs">credit_scores</code> table, which isn&apos;t in the database yet. Once it&apos;s added you can log scores here.</p>
      ) : latest ? (
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-3xl font-semibold tabular-nums text-stone-900 dark:text-stone-50">{latest.score}</p>
            <p className="text-xs text-muted mt-0.5">
              {[latest.bureau, latest.model].filter(Boolean).join(' · ') || 'Score'} · {new Date(latest.as_of + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </p>
            <p className="text-xs mt-1">
              {prev ? <span className={latest.score >= prev.score ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>{latest.score >= prev.score ? '+' : ''}{latest.score - prev.score} since last reading</span> : <span className="text-muted">First reading</span>}
              <span className="text-muted"> · {grade === 'good' ? 'Very good or better (740+)' : grade === 'ok' ? 'Good (670 to 739)' : 'Below 670'}</span>
            </p>
          </div>
          {pts.length > 1 && (
            <svg viewBox={`0 0 ${W} ${H}`} className="w-32 h-9 shrink-0 overflow-visible" role="img" aria-label="Credit score trend">
              <path d={path} fill="none" stroke="var(--fin-in)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            </svg>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted">No score logged yet. There&apos;s no bureau feed, so add one from Credit Karma, your card app, or a lender pull.</p>
      )}

      {adding && (
        <div className="mt-3 pt-3 border-t border-stone-100 dark:border-stone-800 grid grid-cols-2 gap-2">
          <Input label="Score" type="number" inputMode="numeric" value={form.score} onChange={e => setForm(f => ({ ...f, score: e.target.value }))} placeholder="e.g. 742" />
          <Input label="As of" type="date" value={form.as_of} onChange={e => setForm(f => ({ ...f, as_of: e.target.value }))} />
          <Input label="Bureau" value={form.bureau} onChange={e => setForm(f => ({ ...f, bureau: e.target.value }))} placeholder="TransUnion" />
          <Input label="Model" value={form.model} onChange={e => setForm(f => ({ ...f, model: e.target.value }))} placeholder="FICO 8" />
          <div className="col-span-2 flex justify-end gap-2 mt-1">
            <Button size="sm" variant="ghost" onClick={() => setAdding(false)}>Cancel</Button>
            <Button size="sm" onClick={save} disabled={saving || !form.score}>{saving ? 'Saving…' : 'Save'}</Button>
          </div>
        </div>
      )}
    </Panel>
  )
}
