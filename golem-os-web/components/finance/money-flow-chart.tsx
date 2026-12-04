'use client'
import { useState } from 'react'
import { monthLabel, type MonthPoint } from '@/lib/finance-math'

// Series colors (validated categorical slots 1 and 2, stepped for dark mode).
// Money in = blue, money out = orange. Text never wears these colors.
export const SERIES_VARS =
  '[--fin-in:#257de0] [--fin-out:#f47230] dark:[--fin-in:#338ced] dark:[--fin-out:#e76624]'

const usd0 = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const compact = (n: number) => {
  const a = Math.abs(n)
  const s = a >= 1000 ? `$${(a / 1000).toFixed(a >= 10000 ? 0 : 1)}k` : `$${Math.round(a)}`
  return n < 0 ? `-${s}` : s
}

/** Round the axis max up to a tidy number so gridlines land on readable values. */
function niceMax(v: number): number {
  if (v <= 0) return 100
  const mag = 10 ** Math.floor(Math.log10(v))
  const step = [1, 2, 2.5, 5, 10].find(s => s * mag >= v / 4 * 1.0001) ?? 10
  return step * mag * 4
}

function Legend({ inLabel, outLabel }: { inLabel: string; outLabel: string }) {
  return (
    <div className="flex items-center gap-4 text-xs text-muted whitespace-nowrap">
      <span className="flex items-center gap-1.5"><span className="inline-block w-2.5 h-2.5 rounded-sm bg-[var(--fin-in)]" />{inLabel}</span>
      <span className="flex items-center gap-1.5"><span className="inline-block w-2.5 h-2.5 rounded-sm bg-[var(--fin-out)]" />{outLabel}</span>
    </div>
  )
}

/**
 * Month-by-month money in vs money out as paired bars, with net per month in a
 * second, separate chart underneath (one axis per chart, never two on one).
 */
export function MoneyFlowChart({ series, inLabel = 'Money in', outLabel = 'Money out' }: { series: MonthPoint[]; inLabel?: string; outLabel?: string }) {
  const [hover, setHover] = useState<number | null>(null)
  if (series.length === 0) return null

  const W = 720, H = 220, NH = 90
  const padL = 44, padR = 8, padT = 8, padB = 22
  const plotW = W - padL - padR
  const plotH = H - padT - padB
  const max = niceMax(Math.max(...series.map(p => Math.max(p.inflow, p.outflow))))
  const slot = plotW / series.length
  const barW = Math.max(2, Math.min(18, slot * 0.36))
  const gap = 2
  const y = (v: number) => padT + plotH - (v / max) * plotH
  const labelEvery = series.length <= 12 ? 1 : series.length <= 24 ? 2 : 3

  const netAbs = niceMax(Math.max(...series.map(p => Math.abs(p.net)))) / 2
  const nMid = NH / 2
  const ny = (v: number) => nMid - (v / netAbs) * (NH / 2 - 6)

  const h = hover != null ? series[hover] : null
  const tipLeft = hover != null ? ((padL + slot * hover + slot / 2) / W) * 100 : 0

  // A rounded top on the data end, flat on the baseline.
  const bar = (x: number, v: number, base: number) => {
    const top = y(v)
    const height = base - top
    if (height < 0.5) return ''
    const r = Math.min(4, barW / 2, height)
    return `M${x},${base} V${top + r} Q${x},${top} ${x + r},${top} H${x + barW - r} Q${x + barW},${top} ${x + barW},${top + r} V${base} Z`
  }

  return (
    <div className="relative">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-bold uppercase tracking-widest text-muted">{inLabel} vs {outLabel.toLowerCase()}</p>
        <Legend inLabel={inLabel} outLabel={outLabel} />
      </div>
      <div className="overflow-x-auto -mx-1 px-1"><div className="min-w-[560px] relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Monthly money in and money out">
        {[0, 1, 2, 3, 4].map(i => {
          const v = (max / 4) * i
          return (
            <g key={i}>
              <line x1={padL} x2={W - padR} y1={y(v)} y2={y(v)} className="stroke-stone-200 dark:stroke-stone-800" strokeWidth={1} />
              <text x={padL - 6} y={y(v) + 3} textAnchor="end" className="fill-[var(--muted)] text-[10px] tabular-nums">{compact(v)}</text>
            </g>
          )
        })}
        {series.map((p, i) => {
          const cx = padL + slot * i + slot / 2
          const base = y(0)
          return (
            <g key={p.month}>
              {hover === i && <rect x={padL + slot * i} y={padT} width={slot} height={plotH} className="fill-black/[0.04] dark:fill-white/[0.06]" />}
              {p.inflow > 0 && <path d={bar(cx - barW - gap / 2, p.inflow, base)} fill="var(--fin-in)" />}
              {p.outflow > 0 && <path d={bar(cx + gap / 2, p.outflow, base)} fill="var(--fin-out)" />}
              {i % labelEvery === 0 && (
                <text x={cx} y={H - 6} textAnchor="middle" className="fill-[var(--muted)] text-[10px]">
                  {monthLabel(p.month, true)}{p.month.endsWith('-01') || i === 0 ? ` ’${p.month.slice(2, 4)}` : ''}
                </text>
              )}
              <rect
                x={padL + slot * i} y={0} width={slot} height={H} fill="transparent"
                onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
                onTouchStart={() => setHover(i)}
              />
            </g>
          )
        })}
      </svg>

      <p className="text-xs font-bold uppercase tracking-widest text-muted mt-3 mb-1">Net per month</p>
      <svg viewBox={`0 0 ${W} ${NH}`} className="w-full h-auto" role="img" aria-label="Net per month">
        <line x1={padL} x2={W - padR} y1={nMid} y2={nMid} className="stroke-stone-300 dark:stroke-stone-700" strokeWidth={1} />
        <text x={padL - 6} y={nMid + 3} textAnchor="end" className="fill-[var(--muted)] text-[10px]">$0</text>
        <text x={padL - 6} y={ny(netAbs) + 3} textAnchor="end" className="fill-[var(--muted)] text-[10px]">{compact(netAbs)}</text>
        <text x={padL - 6} y={ny(-netAbs) + 3} textAnchor="end" className="fill-[var(--muted)] text-[10px]">{compact(-netAbs)}</text>
        {series.map((p, i) => {
          const x = padL + slot * i + slot / 2 - barW / 2
          const top = Math.min(ny(p.net), nMid)
          const height = Math.abs(ny(p.net) - nMid)
          return (
            <g key={p.month}>
              {hover === i && <rect x={padL + slot * i} y={0} width={slot} height={NH} className="fill-black/[0.04] dark:fill-white/[0.06]" />}
              {height >= 0.5 && <rect x={x} y={top} width={barW} height={height} rx={Math.min(2, barW / 2)} fill={p.net >= 0 ? 'var(--fin-in)' : 'var(--fin-out)'} />}
              <rect
                x={padL + slot * i} y={0} width={slot} height={NH} fill="transparent"
                onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
                onTouchStart={() => setHover(i)}
              />
            </g>
          )
        })}
      </svg>

      {h && (
        <div
          className="pointer-events-none absolute top-6 z-10 -translate-x-1/2 rounded-md border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 shadow-md px-3 py-2 text-xs"
          style={{ left: `clamp(70px, ${tipLeft}%, calc(100% - 70px))` }}
        >
          <p className="font-semibold text-stone-900 dark:text-stone-100 mb-1">{monthLabel(h.month)}</p>
          <p className="flex items-center gap-1.5 text-stone-700 dark:text-stone-300"><span className="w-2 h-2 rounded-sm bg-[var(--fin-in)]" />{inLabel} <span className="ml-auto pl-3 tabular-nums">{usd0(h.inflow)}</span></p>
          <p className="flex items-center gap-1.5 text-stone-700 dark:text-stone-300"><span className="w-2 h-2 rounded-sm bg-[var(--fin-out)]" />{outLabel} <span className="ml-auto pl-3 tabular-nums">{usd0(h.outflow)}</span></p>
          <p className="flex items-center gap-1.5 text-stone-900 dark:text-stone-100 font-medium border-t border-stone-100 dark:border-stone-800 mt-1 pt-1">Net <span className="ml-auto pl-3 tabular-nums">{h.net < 0 ? '-' : ''}{usd0(Math.abs(h.net))}</span></p>
          {h.count === 0 && <p className="text-muted mt-1">Nothing logged</p>}
        </div>
      )}
      </div></div>
    </div>
  )
}
