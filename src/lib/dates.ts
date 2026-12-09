/**
 * Date helpers ported from the live site (design/reference-live.html: `pd`, `doy`,
 * `range`, `shortRange`, poster labels, `daysUntil`) plus `longRange`/`fmtDate`.
 * Event dates are calendar dates (YYYY-MM-DD) with no time zone, so all math runs
 * in UTC to stay identical on the server and in every browser. Client-safe.
 *
 * Words come from Intl in the site's language (`lang`: 'en-US' or 'en-CA', see
 * langOf in ./locales); the default keeps the US wording.
 */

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

const US = 'en-US'

/** Short month name for a 0-based month index: "Jan". */
export function monthShort(index: number, lang = US): string {
  return new Intl.DateTimeFormat(lang, { month: 'short', timeZone: 'UTC' }).format(
    Date.UTC(2027, index, 15),
  )
}

/** Full month name for a 0-based month index: "January". */
export function monthLong(index: number, lang = US): string {
  return new Intl.DateTimeFormat(lang, { month: 'long', timeZone: 'UTC' }).format(
    Date.UTC(2027, index, 15),
  )
}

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
export function range(e: Dated, lang = US): string {
  const year = e.startDate.slice(0, 4)
  return `${shortRange(e, lang)}, ${year}`
}

/** "Jan 19–21", "Jan 30–Feb 2" or "Jan 5" (design `shortRange` / `dayPart`). */
export function shortRange(e: Dated, lang = US): string {
  const s = parseDate(e.startDate)
  const t = parseDate(e.endDate)
  const a = `${monthShort(s.getUTCMonth(), lang)} ${s.getUTCDate()}`
  if (e.startDate === e.endDate) return a
  if (s.getUTCMonth() === t.getUTCMonth()) return `${a}–${t.getUTCDate()}`
  return `${a}–${monthShort(t.getUTCMonth(), lang)} ${t.getUTCDate()}`
}

/**
 * "Tuesday, January 19 to Thursday, January 21, 2027" (reference `longRange`).
 * `to` is the word between the two dates, from the messages ("to").
 */
export function longRange(e: Dated, lang = US, to = 'to'): string {
  const o: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }
  const year = e.startDate.slice(0, 4)
  const s = parseDate(e.startDate).toLocaleDateString(lang, o)
  if (e.startDate === e.endDate) return `${s}, ${year}`
  const t = parseDate(e.endDate).toLocaleDateString(lang, o)
  return `${s} ${to} ${t}, ${year}`
}

/** Poster month label: "Jan" or "Jan–Feb" (reference `posterMonth`). */
export function posterMonth(e: Dated, lang = US): string {
  const a = monthIndex(e.startDate)
  const b = monthIndex(e.endDate)
  return a === b ? monthShort(a, lang) : `${monthShort(a, lang)}–${monthShort(b, lang)}`
}

/** Poster day label: "19–21" or "5" (reference poster `.d`). */
export function posterDays(e: Dated): string {
  const a = dayOfMonth(e.startDate)
  return e.startDate === e.endDate ? `${a}` : `${a}–${dayOfMonth(e.endDate)}`
}

/**
 * Reference `daysUntil`: which relative status line the event page shows, as a
 * message key ("event.status.<key>") plus the day count for "inDays".
 */
export function daysUntil(
  e: Dated,
  today = todayISO(),
): { key: 'ended' | 'now' | 'tomorrow' | 'inDays'; days: number } {
  const n = diffDays(today, e.startDate)
  const end = diffDays(today, e.endDate)
  if (end < 0) return { key: 'ended', days: n }
  if (n <= 0) return { key: 'now', days: n }
  return n === 1 ? { key: 'tomorrow', days: n } : { key: 'inDays', days: n }
}

export function isHappeningNow(e: Dated, today = todayISO()): boolean {
  return e.startDate <= today && today <= e.endDate
}

/** Reference `fmtDate`, default "Nov 18, 2026". */
export function fmtDate(
  s: string,
  opt: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' },
  lang = US,
): string {
  return parseDate(s).toLocaleDateString(lang, { ...opt, timeZone: 'UTC' })
}
