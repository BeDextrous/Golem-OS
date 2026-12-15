export type Recurrence = 'once' | 'yearly' | 'monthly'

function daysInMonth(year: number, month1: number): number {
  return new Date(Date.UTC(year, month1, 0)).getUTCDate()
}

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * Next occurrence of a recurring reminder strictly after `today`.
 * Steps from the ORIGINAL due date (so a Jan 31 monthly reminder goes Feb 28, then back to Mar 31,
 * not stuck on the 28th) and clamps the day to the target month's length (Feb 29 -> Feb 28 in
 * non-leap years). Returns null for one-off reminders.
 */
export function nextDueAfter(due: string, recurrence: Recurrence, today: string): string | null {
  if (recurrence === 'once') return null
  const [y0, m0, d0] = due.split('-').map(Number)
  for (let n = 1; n <= 1200; n++) {
    let y: number
    let m: number
    if (recurrence === 'yearly') {
      y = y0 + n
      m = m0
    } else {
      const total = (m0 - 1) + n
      y = y0 + Math.floor(total / 12)
      m = (total % 12) + 1
    }
    const d = Math.min(d0, daysInMonth(y, m))
    const candidate = `${y}-${pad(m)}-${pad(d)}`
    if (candidate > today) return candidate
  }
  return null
}

/** Add `days` to a 'YYYY-MM-DD' date string (UTC math, so no DST drift). */
export function addDays(ymd: string, days: number): string {
  const d = new Date(`${ymd}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/**
 * When someone is next due for a touch: last contact plus the cadence. With no contact logged yet the
 * clock starts today, so a new cadence does not instantly mark them overdue. Mirrors the database trigger
 * (last interaction + cadence_days), which takes over once interactions are logged.
 */
export function nextTouchDate(lastContact: string | null, cadenceDays: number | null, today: string): string | null {
  if (cadenceDays == null || cadenceDays <= 0) return null
  return addDays(lastContact ?? today, cadenceDays)
}
