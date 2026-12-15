'use client'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, ChevronLeft, ChevronRight, CircleCheck, CircleAlert, Hourglass, Sunrise, Target, CalendarClock, ListChecks } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  BRIEF_AREAS, sortItems, toMinutes, fmtTime,
  type BriefArea, type BriefEvent, type BriefItem, type BriefPayload, type ItemStatus,
} from '@/lib/brief/schema'
import { AREA_META, PRIORITY_META, STATUS_META, DAY_TYPE_META } from './brief-meta'

export type LiveTask = {
  id: number
  name: string
  due_date: string | null
  priority: string | null
  area: BriefArea
  overdue: boolean
}

type Props = {
  brief: BriefPayload
  liveTasks: LiveTask[]
  /** Today in the app timezone, to flag a brief from an earlier day and place the "now" marker */
  today: string
  variant?: 'home' | 'full'
  prevDate?: string | null
  nextDate?: string | null
}

const DAY_START = 7 * 60
const DAY_END = 21 * 60

function fmtDate(d: string, opts: Intl.DateTimeFormatOptions) {
  return new Date(`${d}T12:00:00`).toLocaleDateString('en-US', opts)
}

function AreaDot({ area, size = 8 }: { area: BriefArea; size?: number }) {
  return (
    <span
      className="inline-block rounded-full shrink-0"
      style={{ width: size, height: size, backgroundColor: AREA_META[area].color }}
      aria-hidden="true"
    />
  )
}

function AreaTag({ area }: { area: BriefArea }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-stone-600 dark:text-stone-300">
      <AreaDot area={area} size={7} />
      {AREA_META[area].label}
    </span>
  )
}

function SectionLabel({ icon, children, count }: { icon: React.ReactNode; children: React.ReactNode; count?: number }) {
  return (
    <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted mb-2.5">
      {icon}
      {children}
      {count != null && count > 0 && <span className="tabular-nums font-semibold normal-case tracking-normal">· {count}</span>}
    </h3>
  )
}

function ItemCard({ item, index }: { item: BriefItem; index: number }) {
  const a = AREA_META[item.area]
  const p = PRIORITY_META[item.priority]
  const dim = item.status === 'resolved' || item.status === 'fyi'
  return (
    <li
      className={cn(
        'relative rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 pl-4 pr-3 py-3 overflow-hidden',
        dim && 'bg-transparent dark:bg-transparent'
      )}
    >
      <span className="absolute left-0 top-0 bottom-0 w-1" style={{ backgroundColor: a.color }} aria-hidden="true" />
      <div className="flex items-start gap-3">
        <span className="text-xs tabular-nums text-stone-300 dark:text-stone-600 pt-0.5 w-4 shrink-0">{index + 1}</span>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-1">
            {item.status === 'needs_you' && (
              <span className={cn('text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded', p.className)}>
                {p.label}
              </span>
            )}
            <AreaTag area={item.area} />
            {item.due && (
              <span className="text-[11px] text-stone-500 dark:text-stone-400 inline-flex items-center gap-1">
                <CalendarClock size={11} aria-hidden="true" /> {item.due}
              </span>
            )}
          </div>
          <p className={cn('text-sm font-semibold text-stone-900 dark:text-stone-50 leading-snug', dim && 'font-medium text-stone-700 dark:text-stone-300')}>
            {item.title}
          </p>
          {item.detail && (
            <p className="text-[13px] text-stone-600 dark:text-stone-400 mt-1 leading-relaxed">{item.detail}</p>
          )}
          {(item.source || item.action) && (
            <div className="flex flex-wrap items-center gap-3 mt-2">
              {item.source && (
                item.source.url ? (
                  <a href={item.source.url} target="_blank" rel="noopener noreferrer"
                     className="text-xs text-stone-500 dark:text-stone-400 underline decoration-stone-300 underline-offset-2 hover:text-stone-800 dark:hover:text-stone-200 inline-flex items-center gap-0.5">
                    {item.source.label}<ArrowUpRight size={11} aria-hidden="true" />
                  </a>
                ) : (
                  <span className="text-xs text-stone-500 dark:text-stone-400">{item.source.label}</span>
                )
              )}
              {item.action && (
                <a href={item.action.url} target={item.action.url.startsWith('/') ? undefined : '_blank'} rel="noopener noreferrer"
                   className="text-xs font-medium px-2.5 py-1 rounded-md text-white hover:opacity-90"
                   style={{ backgroundColor: a.color }}>
                  {item.action.label}
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </li>
  )
}

function DayStrip({ events, showNow }: { events: BriefEvent[]; showNow: boolean }) {
  const [nowMin, setNowMin] = useState<number | null>(null)
  useEffect(() => {
    if (!showNow) return
    const tick = () => {
      const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date())
      const h = Number(parts.find(p => p.type === 'hour')?.value ?? 0) % 24
      const m = Number(parts.find(p => p.type === 'minute')?.value ?? 0)
      setNowMin(h * 60 + m)
    }
    tick()
    const id = setInterval(tick, 60_000)
    return () => clearInterval(id)
  }, [showNow])

  const timed = events.filter(e => e.start)
  const span = DAY_END - DAY_START
  const pct = (m: number) => `${Math.min(100, Math.max(0, ((m - DAY_START) / span) * 100))}%`
  const hours = [8, 10, 12, 14, 16, 18, 20]

  return (
    <div className="relative h-10 rounded-md bg-stone-100/70 dark:bg-stone-800/50 overflow-hidden" aria-hidden="true">
      {hours.map(h => (
        <span key={h} className="absolute top-0 bottom-0 border-l border-stone-200 dark:border-stone-700" style={{ left: pct(h * 60) }}>
          <span className="absolute bottom-0.5 left-1 text-[9px] text-stone-400 tabular-nums">{h > 12 ? h - 12 : h}{h >= 12 ? 'p' : 'a'}</span>
        </span>
      ))}
      {timed.map((e, i) => {
        const s = toMinutes(e.start!)
        const en = e.end ? toMinutes(e.end) : s + 30
        const w = Math.max(((Math.min(en, DAY_END) - Math.max(s, DAY_START)) / span) * 100, 0.8)
        return (
          <span
            key={i}
            className={cn('absolute top-1.5 h-5 rounded-sm', e.optional && 'opacity-40')}
            style={{ left: pct(s), width: `${w}%`, backgroundColor: AREA_META[e.area].color }}
            title={e.title}
          />
        )
      })}
      {nowMin != null && nowMin >= DAY_START && nowMin <= DAY_END && (
        <span className="absolute top-0 bottom-0 w-0.5 bg-red-600" style={{ left: pct(nowMin) }} />
      )}
    </div>
  )
}

function Agenda({ events }: { events: BriefEvent[] }) {
  if (events.length === 0) return <p className="text-sm text-muted italic">Nothing on the calendar.</p>
  const sorted = [...events].sort((a, b) => (a.start ?? '00:00').localeCompare(b.start ?? '00:00'))
  return (
    <ol className="space-y-2">
      {sorted.map((e, i) => (
        <li key={i} className={cn('flex gap-3', e.optional && 'opacity-60')}>
          <span className="w-16 shrink-0 text-xs tabular-nums text-stone-500 dark:text-stone-400 pt-0.5 text-right">
            {e.start ? fmtTime(e.start) : 'All day'}
          </span>
          <span className="w-1 rounded-full shrink-0" style={{ backgroundColor: AREA_META[e.area].color }} aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-stone-900 dark:text-stone-50 leading-snug">
              {e.url ? (
                <a href={e.url} target="_blank" rel="noopener noreferrer" className="hover:underline underline-offset-2">{e.title}</a>
              ) : e.title}
              {e.kind === 'deadline' && <span className="ml-1.5 text-[10px] font-semibold uppercase text-red-700 dark:text-red-400">Deadline</span>}
            </p>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {[e.end && e.start ? `until ${fmtTime(e.end)}` : null, e.location, AREA_META[e.area].label].filter(Boolean).join(' · ')}
            </p>
            {e.note && <p className="text-xs text-stone-600 dark:text-stone-300 mt-0.5">{e.note}</p>}
          </div>
        </li>
      ))}
    </ol>
  )
}

export function BriefView({ brief, liveTasks, today, variant = 'full', prevDate, nextDate }: Props) {
  const [filter, setFilter] = useState<BriefArea | 'all'>('all')
  const stale = brief.date !== today
  const dt = DAY_TYPE_META[brief.day_type]

  const pass = <T extends { area: BriefArea }>(x: T) => filter === 'all' || x.area === filter

  const byStatus = useMemo(() => {
    const out: Record<ItemStatus, BriefItem[]> = { needs_you: [], waiting: [], resolved: [], fyi: [] }
    sortItems(brief.items).forEach(i => out[i.status].push(i))
    return out
  }, [brief.items])

  // Area chips: only areas that appear anywhere, with their open-item count
  const areaCounts = useMemo(() => {
    const counts = new Map<BriefArea, number>()
    const bump = (a: BriefArea, n: number) => counts.set(a, (counts.get(a) ?? 0) + n)
    brief.items.forEach(i => bump(i.area, i.status === 'needs_you' ? 1 : 0))
    brief.timeline.forEach(e => bump(e.area, 0))
    liveTasks.forEach(t => bump(t.area, 1))
    return BRIEF_AREAS.filter(a => counts.has(a)).map(a => ({ area: a, n: counts.get(a)! }))
  }, [brief.items, brief.timeline, liveTasks])

  const needs = byStatus.needs_you.filter(pass)
  const waiting = byStatus.waiting.filter(pass)
  const later = [...byStatus.resolved, ...byStatus.fyi].filter(pass)
  const events = brief.timeline.filter(pass)
  const tasks = liveTasks.filter(pass)
  const p1 = byStatus.needs_you.filter(i => i.priority === 'p1').length

  return (
    <section aria-label="Morning brief" className="rounded-xl border border-stone-200 dark:border-stone-800 overflow-hidden bg-stone-50/60 dark:bg-stone-950/40">
      {/* ── Header band ─────────────────────────────── */}
      <div className="px-4 sm:px-6 pt-5 pb-4 bg-white dark:bg-stone-900 border-b border-stone-200 dark:border-stone-800">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <Sunrise size={14} className="text-dextrous-400" aria-hidden="true" />
          <p className="text-xs font-bold uppercase tracking-widest text-muted">Morning brief</p>
          <span className="text-xs text-muted">· {fmtDate(brief.date, { weekday: 'long', month: 'long', day: 'numeric' })}</span>
          <span className={cn('text-[11px] font-medium px-2 py-0.5 rounded-full', dt.className)}>{dt.label}</span>
          {p1 > 0 && (
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-red-600 text-white dark:bg-red-500">
              {p1} for today
            </span>
          )}
          {variant === 'full' && (prevDate || nextDate) && (
            <span className="ml-auto flex items-center gap-1">
              {prevDate ? (
                <Link href={`/brief?date=${prevDate}`} aria-label="Previous brief" className="p-1 rounded hover:bg-stone-100 dark:hover:bg-stone-800"><ChevronLeft size={16} /></Link>
              ) : <span className="w-6" />}
              {nextDate ? (
                <Link href={`/brief?date=${nextDate}`} aria-label="Next brief" className="p-1 rounded hover:bg-stone-100 dark:hover:bg-stone-800"><ChevronRight size={16} /></Link>
              ) : <span className="w-6" />}
            </span>
          )}
        </div>
        {stale && (
          <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 rounded px-2 py-1 mb-2 inline-block">
            This is {fmtDate(brief.date, { weekday: 'long' })}&rsquo;s brief. Today&rsquo;s hasn&rsquo;t landed yet.
          </p>
        )}
        <h2 className="text-xl sm:text-2xl font-semibold text-stone-900 dark:text-stone-50 leading-tight text-balance">
          {brief.headline}
        </h2>
        {brief.subhead && <p className="text-sm text-stone-600 dark:text-stone-400 mt-1.5 max-w-3xl">{brief.subhead}</p>}

        {areaCounts.length > 1 && (
          <div className="flex flex-wrap gap-1.5 mt-4" role="group" aria-label="Filter by life area">
            <button
              onClick={() => setFilter('all')}
              className={cn('text-xs px-2.5 py-1 rounded-full border transition-colors',
                filter === 'all' ? 'bg-stone-900 text-white border-stone-900 dark:bg-stone-100 dark:text-stone-900 dark:border-stone-100'
                                 : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:border-stone-400')}
              aria-pressed={filter === 'all'}
            >
              All
            </button>
            {areaCounts.map(({ area, n }) => {
              const on = filter === area
              return (
                <button
                  key={area}
                  onClick={() => setFilter(on ? 'all' : area)}
                  aria-pressed={on}
                  className={cn('text-xs px-2.5 py-1 rounded-full border inline-flex items-center gap-1.5 transition-colors',
                    on ? 'text-white border-transparent' : 'border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:border-stone-400')}
                  style={on ? { backgroundColor: AREA_META[area].color } : { backgroundColor: AREA_META[area].soft }}
                >
                  {!on && <AreaDot area={area} size={7} />}
                  {AREA_META[area].label}
                  {n > 0 && <span className="tabular-nums opacity-80">{n}</span>}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* ── Body ─────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 px-4 sm:px-6 py-5">
        <div className="lg:col-span-3 space-y-6 min-w-0">
          {brief.focus.length > 0 && filter === 'all' && (
            <div>
              <SectionLabel icon={<Target size={13} aria-hidden="true" />}>If you do three things</SectionLabel>
              <ol className="space-y-1.5">
                {brief.focus.map((f, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-stone-800 dark:text-stone-200">
                    <span className="mt-0.5 w-5 h-5 shrink-0 rounded-full text-[11px] font-semibold text-white flex items-center justify-center"
                          style={{ backgroundColor: AREA_META[f.area].color }}>{i + 1}</span>
                    <span className="leading-snug pt-0.5">{f.text}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          <div>
            <SectionLabel icon={<CircleAlert size={13} aria-hidden="true" />} count={needs.length}>{STATUS_META.needs_you.label}</SectionLabel>
            {needs.length === 0 ? (
              <p className="text-sm text-muted italic">{STATUS_META.needs_you.empty}</p>
            ) : (
              <ul className="space-y-2">{needs.map((it, i) => <ItemCard key={i} item={it} index={i} />)}</ul>
            )}
          </div>

          {waiting.length > 0 && (
            <div>
              <SectionLabel icon={<Hourglass size={13} aria-hidden="true" />} count={waiting.length}>{STATUS_META.waiting.label}</SectionLabel>
              <ul className="space-y-2">{waiting.map((it, i) => <ItemCard key={i} item={it} index={i} />)}</ul>
            </div>
          )}

          {later.length > 0 && (
            <details className="group">
              <summary className="cursor-pointer list-none flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted hover:text-stone-700 dark:hover:text-stone-300">
                <CircleCheck size={13} aria-hidden="true" />
                Sorted &amp; FYI · {later.length}
                <ChevronRight size={13} className="transition-transform group-open:rotate-90" aria-hidden="true" />
              </summary>
              <ul className="space-y-2 mt-2.5">{later.map((it, i) => <ItemCard key={i} item={it} index={i} />)}</ul>
            </details>
          )}
        </div>

        <div className="lg:col-span-2 space-y-6 min-w-0">
          <div>
            <SectionLabel icon={<CalendarClock size={13} aria-hidden="true" />} count={events.length}>The day</SectionLabel>
            <div className="mb-3"><DayStrip events={events} showNow={!stale} /></div>
            <Agenda events={events} />
          </div>

          <div>
            <SectionLabel icon={<ListChecks size={13} aria-hidden="true" />} count={tasks.length}>From GOLEMS tasks</SectionLabel>
            {tasks.length === 0 ? (
              <p className="text-sm text-muted italic">No tasks due today or overdue.</p>
            ) : (
              <ul className="space-y-1">
                {tasks.slice(0, 8).map(t => (
                  <li key={t.id} className="flex items-center gap-2 text-sm">
                    <AreaDot area={t.area} />
                    <span className="flex-1 truncate text-stone-800 dark:text-stone-200">{t.name}</span>
                    {t.priority === 'High' && <span className="text-[10px] font-semibold uppercase text-red-700 dark:text-red-400">High</span>}
                    <span className={cn('text-xs tabular-nums shrink-0', t.overdue ? 'text-red-700 dark:text-red-400 font-medium' : 'text-muted')}>
                      {t.overdue && t.due_date ? fmtDate(t.due_date, { month: 'short', day: 'numeric' }) : 'today'}
                    </span>
                  </li>
                ))}
                {tasks.length > 8 && (
                  <li><Link href="/focus" className="text-xs text-muted hover:underline">+{tasks.length - 8} more in Focus</Link></li>
                )}
              </ul>
            )}
          </div>

          {brief.tomorrow && (brief.tomorrow.summary || brief.tomorrow.events.length > 0) && (
            <div className="rounded-lg border border-dashed border-stone-300 dark:border-stone-700 p-3">
              <SectionLabel icon={<Sunrise size={13} aria-hidden="true" />}>Tomorrow</SectionLabel>
              {brief.tomorrow.summary && <p className="text-sm text-stone-700 dark:text-stone-300 mb-2">{brief.tomorrow.summary}</p>}
              <ul className="space-y-1">
                {brief.tomorrow.events.filter(pass).map((e, i) => (
                  <li key={i} className="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-400">
                    <AreaDot area={e.area} size={6} />
                    <span className="tabular-nums w-14 shrink-0">{e.start ? fmtTime(e.start) : 'All day'}</span>
                    <span className="truncate">{e.title}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* ── Footer ───────────────────────────────────── */}
      <div className="px-4 sm:px-6 py-2.5 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
        {brief.sources.map(s => (
          <span key={s.name} className="inline-flex items-center gap-1" title={s.note ?? undefined}>
            <span className={cn('w-1.5 h-1.5 rounded-full', s.ok ? 'bg-life-400' : 'bg-red-500')} aria-hidden="true" />
            {s.name}{!s.ok && ' (not read)'}
          </span>
        ))}
        {brief.generated_at && (
          <span>Generated {new Date(brief.generated_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' })}</span>
        )}
        {variant === 'home' && (
          <Link href="/brief" className="ml-auto hover:text-stone-700 dark:hover:text-stone-300">Past briefs →</Link>
        )}
      </div>
    </section>
  )
}

export function BriefEmpty({ message }: { message: string }) {
  return (
    <section className="rounded-xl border border-dashed border-stone-300 dark:border-stone-700 px-5 py-4 flex items-center gap-3">
      <Sunrise size={16} className="text-dextrous-400 shrink-0" aria-hidden="true" />
      <p className="text-sm text-muted">{message}</p>
    </section>
  )
}
