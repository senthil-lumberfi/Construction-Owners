/**
 * Date helpers ported from the live site (design/reference-live.html: `pd`, `doy`,
 * `range`, `shortRange`, poster labels, `daysUntil`) plus `longRange`/`fmtDate`.
 * Event dates are calendar dates (YYYY-MM-DD) with no time zone, so all math runs
 * in UTC to stay identical on the server and in every browser. Client-safe.
 */
import { MON } from '../data/options.ts'

type Dated = { startDate: string; endDate: string }
/** An event's dates: both null while they're to be announced. */
export type MaybeDated = { startDate: string | null; endDate: string | null }

/** Shown instead of the dates while an event has none. */
export const DATES_TBA = 'Dates to be announced'

/** Events with both dates set (undated ones stay off the calendar, month pages, .ics…). */
export function isDated<T extends MaybeDated>(e: T): e is T & Dated {
  return Boolean(e.startDate && e.endDate)
}

/** "Dates to be announced", plus the timing note in brackets when there is one. */
export function datesTba(e: { timingNote?: string | null }): string {
  const note = e.timingNote?.trim()
  return note ? `${DATES_TBA} (${note})` : DATES_TBA
}

/** The event's dates in the given format (default "Jan 19–21"), or `datesTba`. */
export function whenText(
  e: MaybeDated & { timingNote?: string | null },
  format: (d: Dated) => string = shortRange,
): string {
  return isDated(e) ? format(e) : datesTba(e)
}

/** Listing order: dated events by start date, then undated ones; ties by name. */
export function compareByDate<T extends MaybeDated & { name: string }>(a: T, b: T): number {
  if (a.startDate && b.startDate) {
    return a.startDate.localeCompare(b.startDate) || a.name.localeCompare(b.name)
  }
  if (a.startDate || b.startDate) return a.startDate ? -1 : 1
  return a.name.localeCompare(b.name)
}

const DAY = 864e5

/** YYYY-MM-DD → Date at UTC midnight. */
export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

export function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export function addDays(s: string, n: number): string {
  return toISODate(new Date(parseDate(s).getTime() + n * DAY))
}

/** Whole days from a to b (b − a). */
export function diffDays(a: string, b: string): number {
  return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / DAY)
}

/** 0-based month index. */
export function monthIndex(s: string): number {
  return parseDate(s).getUTCMonth()
}

export function dayOfMonth(s: string): number {
  return parseDate(s).getUTCDate()
}

/** 0-based day of year (reference `doy`). */
export function dayOfYear(s: string): number {
  return diffDays(`${s.slice(0, 4)}-01-01`, s)
}

/** Today's date (YYYY-MM-DD) in the given time zone. Default: US Eastern. */
export function todayISO(timeZone = 'America/New_York', now = new Date()): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

/**
 * "Jan 19–21, 2027", "Jan 30–Feb 2, 2027" or "Jan 5, 2027".
 */
export function range(e: Dated): string {
  const year = e.startDate.slice(0, 4)
  return `${shortRange(e)}, ${year}`
}

/** "Jan 19–21", "Jan 30–Feb 2" or "Jan 5" (design `shortRange` / `dayPart`). */
export function shortRange(e: Dated): string {
  const s = parseDate(e.startDate)
  const t = parseDate(e.endDate)
  const a = `${MON[s.getUTCMonth()]} ${s.getUTCDate()}`
  if (e.startDate === e.endDate) return a
  if (s.getUTCMonth() === t.getUTCMonth()) return `${a}–${t.getUTCDate()}`
  return `${a}–${MON[t.getUTCMonth()]} ${t.getUTCDate()}`
}

/** "Tuesday, January 19 to Thursday, January 21, 2027" (reference `longRange`). */
export function longRange(e: Dated): string {
  const o: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }
  const year = e.startDate.slice(0, 4)
  const s = parseDate(e.startDate).toLocaleDateString('en-US', o)
  if (e.startDate === e.endDate) return `${s}, ${year}`
  const t = parseDate(e.endDate).toLocaleDateString('en-US', o)
  return `${s} to ${t}, ${year}`
}

/** Poster month label: "Jan" or "Jan–Feb" (reference `posterMonth`). */
export function posterMonth(e: Dated): string {
  const a = monthIndex(e.startDate)
  const b = monthIndex(e.endDate)
  return a === b ? MON[a] : `${MON[a]}–${MON[b]}`
}

/** Poster day label: "19–21" or "5" (reference poster `.d`). */
export function posterDays(e: Dated): string {
  const a = dayOfMonth(e.startDate)
  return e.startDate === e.endDate ? `${a}` : `${a}–${dayOfMonth(e.endDate)}`
}

/** Reference `daysUntil`: relative status line on the event page. */
export function daysUntil(e: Dated, today = todayISO()): string {
  const n = diffDays(today, e.startDate)
  const end = diffDays(today, e.endDate)
  if (end < 0) return 'This event has ended'
  if (n <= 0) return 'Happening now'
  return n === 1 ? 'Starts tomorrow' : `Starts in ${n} days`
}

export function isHappeningNow(e: Dated, today = todayISO()): boolean {
  return e.startDate <= today && today <= e.endDate
}

/** Reference `fmtDate`, default "Nov 18, 2026". */
export function fmtDate(
  s: string,
  opt: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' },
): string {
  return parseDate(s).toLocaleDateString('en-US', { ...opt, timeZone: 'UTC' })
}
