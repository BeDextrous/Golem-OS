'use client'
import { useMemo } from 'react'
import { Plus } from 'lucide-react'
import { useCrudDrawer } from '@/lib/use-crud-drawer'
import { Button, Input, Select, Textarea } from '@/components/ui'
import { ItemDrawer } from '@/components/data/item-drawer'
import { KIND_LABEL, KIND_ORDER, isActive, monthlyInterest, summarizeDebts } from '@/lib/debt-math'
import { todayStr } from '@/lib/utils'
import type { DebtRow } from '@/types/entities'

type Form = Partial<Omit<DebtRow, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'archived_at'>>

const KIND_OPTS = KIND_ORDER.map(k => ({ value: k, label: KIND_LABEL[k].replace(/s$/, '') }))
const STATUS_OPTS = [
  { value: 'active', label: 'Active' },
  { value: 'paid_off', label: 'Paid off' },
]

const usd = (n: number | null | undefined, digits = 2) =>
  n == null ? '—' : `$${n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`

const numOrUndef = (v: string) => (v === '' ? undefined : Number(v))

export function DebtsView({ initialItems, defaultPillar = 'life' }: { initialItems: DebtRow[]; defaultPillar?: string }) {
  const {
    items, form, upd, drawerOpen, closeDrawer, editItem,
    openNew, openEdit, save: handleSave, remove: handleDelete,
  } = useCrudDrawer<DebtRow, Form>({
    table: 'debts',
    initialItems,
    newForm: () => ({ pillar: defaultPillar, kind: 'credit_card', status: 'active', balance: 0, balance_as_of: todayStr() }),
    toForm: item => ({
      name: item.name, pillar: item.pillar, kind: item.kind, lender: item.lender, balance: item.balance,
      apr: item.apr, min_payment: item.min_payment, credit_limit: item.credit_limit, due_day: item.due_day,
      status: item.status, balance_as_of: item.balance_as_of, source: item.source, notes: item.notes,
      comments: item.comments,
    }),
    validate: f => (f.name?.trim() ? null : 'Name is required'),
    toPayload: f => ({ ...f, pillar: defaultPillar, balance: f.balance ?? 0 }),
    messages: { created: 'Debt added', updated: 'Updated', deleted: 'Deleted' },
  })

  const summary = useMemo(() => summarizeDebts(items), [items])

  const groups = useMemo(() => {
    const active = items.filter(isActive)
    return KIND_ORDER
      .map(kind => ({
        kind,
        rows: active.filter(d => d.kind === kind).sort((a, b) => b.balance - a.balance),
      }))
      .filter(g => g.rows.length > 0)
  }, [items])

  const paidOff = useMemo(() => items.filter(d => !isActive(d)), [items])

  const tiles = [
    { label: 'Total owed', value: usd(summary.total, 0) },
    { label: 'Minimums / mo', value: usd(summary.monthlyMinimum, 0) },
    { label: 'Interest / mo (est.)', value: usd(summary.monthlyInterest, 0) },
    { label: 'Avg APR', value: summary.weightedApr == null ? '—' : `${summary.weightedApr.toFixed(2)}%` },
    { label: 'Card utilization', value: summary.cardUtilization == null ? '—' : `${summary.cardUtilization.toFixed(0)}%` },
  ]

  const row = (d: DebtRow, idx: number) => (
    <button
      key={d.id}
      onClick={() => openEdit(d)}
      className={`w-full text-left flex items-center gap-3 px-4 py-3 hover:bg-stone-50 dark:hover:bg-stone-800/50 transition-colors ${idx > 0 ? 'border-t border-stone-100 dark:border-stone-800' : ''}`}
    >
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">{d.name}</p>
        <p className="text-xs text-muted truncate">
          {[
            d.lender,
            d.apr != null ? `${d.apr}% APR` : null,
            d.min_payment != null ? `min ${usd(d.min_payment, 0)}` : null,
            d.due_day != null ? `due day ${d.due_day}` : null,
            d.status === 'active' && d.apr != null && d.balance > 0 ? `~${usd(monthlyInterest(d), 0)}/mo interest` : null,
          ].filter(Boolean).join(' · ')}
        </p>
      </div>
      <div className="text-right shrink-0">
        <p className="text-sm font-semibold tabular-nums text-stone-700 dark:text-stone-300">{usd(d.balance)}{d.status === 'active' && d.balance === 0 ? '*' : ''}</p>
        {d.balance_as_of && <p className="text-xs text-muted">as of {d.balance_as_of}</p>}
      </div>
    </button>
  )

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-stone-900 dark:text-stone-50">Debts</h1>
          <p className="text-xs text-muted mt-0.5">{summary.activeCount} active</p>
        </div>
        <Button onClick={openNew} size="sm"><Plus size={14} /> New Debt</Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {tiles.map(t => (
          <div key={t.label} className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg px-3 py-2.5">
            <p className="text-[11px] uppercase tracking-wide text-muted">{t.label}</p>
            <p className="text-lg font-semibold tabular-nums text-stone-900 dark:text-stone-50 mt-0.5">{t.value}</p>
          </div>
        ))}
      </div>

      <div className="space-y-6">
        {groups.map(g => {
          const subtotal = g.rows.reduce((s, d) => s + d.balance, 0)
          return (
            <section key={g.kind}>
              <div className="flex items-baseline justify-between mb-2">
                <p className="text-xs font-bold uppercase tracking-widest text-muted">{KIND_LABEL[g.kind]}</p>
                <p className="text-xs text-muted tabular-nums">{usd(subtotal, 0)}</p>
              </div>
              <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg overflow-hidden">
                {g.rows.map(row)}
              </div>
            </section>
          )
        })}

        {paidOff.length > 0 && (
          <section>
            <p className="text-xs font-bold uppercase tracking-widest text-muted mb-2">Paid off</p>
            <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg overflow-hidden opacity-70">
              {paidOff.map(row)}
            </div>
          </section>
        )}
      </div>

      {items.length === 0 && (
        <div className="text-center py-16 text-muted">
          <p className="text-sm">No debts tracked yet.</p>
        </div>
      )}

      <ItemDrawer
        open={drawerOpen}
        onClose={closeDrawer}
        title={editItem ? 'Edit Debt' : 'New Debt'}
        onSave={handleSave}
        onDelete={editItem ? handleDelete : undefined}
        comments={form.comments}
        onCommentsChange={v => upd('comments', v)}
      >
        <Input label="Name" value={form.name ?? ''} onChange={e => upd('name', e.target.value)} placeholder="e.g. Chase Freedom" />
        <Select label="Type" value={form.kind ?? 'credit_card'} onChange={e => upd('kind', e.target.value)} options={KIND_OPTS} />
        <Input label="Lender" value={form.lender ?? ''} onChange={e => upd('lender', e.target.value)} />
        <Input label="Balance" type="number" step="0.01" min="0" value={form.balance ?? ''} onChange={e => upd('balance', numOrUndef(e.target.value))} />
        <Input label="APR %" type="number" step="0.001" min="0" max="100" value={form.apr ?? ''} onChange={e => upd('apr', numOrUndef(e.target.value))} />
        <Input label="Minimum payment / mo" type="number" step="0.01" min="0" value={form.min_payment ?? ''} onChange={e => upd('min_payment', numOrUndef(e.target.value))} />
        <Input label="Credit limit" type="number" step="0.01" min="0" value={form.credit_limit ?? ''} onChange={e => upd('credit_limit', numOrUndef(e.target.value))} />
        <Input label="Due day of month" type="number" step="1" min="1" max="31" value={form.due_day ?? ''} onChange={e => upd('due_day', numOrUndef(e.target.value))} />
        <Input label="Balance as of" type="date" value={form.balance_as_of ?? ''} onChange={e => upd('balance_as_of', e.target.value || undefined)} />
        <Select label="Status" value={form.status ?? 'active'} onChange={e => upd('status', e.target.value)} options={STATUS_OPTS} />
        <Input label="Source" value={form.source ?? ''} onChange={e => upd('source', e.target.value)} placeholder="statement, credit report, lender page" />
        <Textarea label="Notes" value={form.notes ?? ''} onChange={e => upd('notes', e.target.value)} rows={3} />
      </ItemDrawer>
    </div>
  )
}
