'use client'
import { useState } from 'react'
import { Landmark, ChevronDown, ChevronUp } from 'lucide-react'
import type { FinanceBriefRow } from '@/types/entities'

const KIND_STYLE: Record<string, string> = {
  brief:          'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300',
  recommendation: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  alert:          'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300',
  plan:           'bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300',
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/**
 * Shows what the Finance Minister Claude project has published for this pillar.
 * The latest brief is open; older ones collapse underneath. Renders nothing when
 * there are no briefs, so the finances page looks unchanged until it publishes.
 */
export function FinanceMinisterBriefs({ briefs }: { briefs: FinanceBriefRow[] }) {
  const [openId, setOpenId] = useState<number | null>(briefs[0]?.id ?? null)
  if (briefs.length === 0) return null

  return (
    <section aria-label="Finance Minister" className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-stone-100 dark:border-stone-800">
        <Landmark size={14} className="text-muted" />
        <p className="text-xs font-bold uppercase tracking-widest text-muted">Finance Minister</p>
      </div>
      {briefs.map((b, idx) => {
        const open = openId === b.id
        return (
          <div key={b.id} className={idx > 0 ? 'border-t border-stone-100 dark:border-stone-800' : ''}>
            <button
              onClick={() => setOpenId(open ? null : b.id)}
              aria-expanded={open}
              className="w-full text-left flex items-center gap-3 px-4 py-3 hover:bg-stone-50 dark:hover:bg-stone-800/50 transition-colors"
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">{b.title}</p>
                <p className="text-xs text-muted">
                  {b.period ? `${b.period} · ` : ''}{fmtDate(b.created_at)}
                </p>
              </div>
              <span className={`text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded ${KIND_STYLE[b.kind] ?? KIND_STYLE.brief}`}>
                {b.kind}
              </span>
              {open ? <ChevronUp size={14} className="text-muted shrink-0" /> : <ChevronDown size={14} className="text-muted shrink-0" />}
            </button>
            {open && b.body && (
              <div className="px-4 pb-4 text-sm text-stone-700 dark:text-stone-300 whitespace-pre-wrap leading-relaxed">
                {b.body}
              </div>
            )}
          </div>
        )
      })}
    </section>
  )
}
