import { PILLARS } from '@/types/pillar'
import type { BriefArea, BriefPriority, ItemStatus } from '@/lib/brief/schema'

/** Life areas: the four GOLEMS pillars plus Health, split out of Life so care items stand apart. */
export const AREA_META: Record<BriefArea, { label: string; color: string; soft: string }> = {
  dextrous:   { label: PILLARS.dextrous.label,   color: PILLARS.dextrous.color,   soft: 'rgba(218,107,81,0.12)' },
  life:       { label: PILLARS.life.label,       color: PILLARS.life.color,       soft: 'rgba(127,169,138,0.14)' },
  health:     { label: 'Health',                 color: '#C4677A',                soft: 'rgba(196,103,122,0.12)' },
  palette:    { label: PILLARS.palette.shortLabel ?? 'Palette', color: PILLARS.palette.color, soft: 'rgba(142,90,147,0.12)' },
  pagemaster: { label: PILLARS.pagemaster.label, color: PILLARS.pagemaster.color, soft: 'rgba(60,110,113,0.13)' },
}

export const PRIORITY_META: Record<BriefPriority, { label: string; className: string }> = {
  p1: { label: 'Today',     className: 'bg-red-600 text-white dark:bg-red-500' },
  p2: { label: 'This week', className: 'bg-amber-100 text-amber-900 ring-1 ring-amber-300 dark:bg-amber-900/40 dark:text-amber-200 dark:ring-amber-700' },
  p3: { label: 'When free', className: 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300' },
}

export const STATUS_META: Record<ItemStatus, { label: string; empty: string }> = {
  needs_you: { label: 'Needs you',          empty: 'Nothing needs you this morning.' },
  waiting:   { label: 'Waiting on others',  empty: '' },
  resolved:  { label: 'Sorted since yesterday', empty: '' },
  fyi:       { label: 'FYI',                empty: '' },
}

export const DAY_TYPE_META = {
  heavy:  { label: 'Heavy day',  className: 'bg-red-50 text-red-800 ring-1 ring-red-200 dark:bg-red-950/40 dark:text-red-200 dark:ring-red-900' },
  normal: { label: 'Steady day', className: 'bg-amber-50 text-amber-900 ring-1 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-900' },
  open:   { label: 'Open day',   className: 'bg-life-50 text-life-800 ring-1 ring-life-200 dark:bg-life-900/40 dark:text-life-100 dark:ring-life-800' },
} as const
