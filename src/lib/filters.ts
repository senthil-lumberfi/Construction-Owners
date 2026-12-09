/**
 * Event filtering (reference `matches`). Pure and client-safe: used by
 * src/lib/data.ts on the server and by the All events page in the browser, so
 * filter results are identical in both places.
 */
import { MONTH_SLUGS } from '../data/options.ts'

import { isDated, monthIndex } from './dates.ts'
import type { Event, EventFilters } from './types'

/** Month filter value ("january" or 0–11, also as a string) → 0-based index, or null. */
export function resolveMonth(month: EventFilters['month']): number | null {
  if (month === undefined || month === null || month === '') return null
  if (typeof month === 'number') return month >= 0 && month < 12 ? month : null
  const bySlug = MONTH_SLUGS.indexOf(month.toLowerCase())
  if (bySlug >= 0) return bySlug
  const n = Number(month)
  return Number.isInteger(n) && n >= 0 && n < 12 ? n : null
}

/** Text the free-text search looks through (spec §4a). */
function haystack(e: Event): string {
  return [
    e.name,
    e.city?.name ?? '',
    e.organizer,
    e.venue ?? '',
    e.region?.name ?? '',
    e.region?.code ?? '',
    ...e.segments.map((s) => s.label),
    e.tradeFocus,
    e.format,
  ]
    .join(' ')
    .toLowerCase()
}

export function matchesFilters(e: Event, f: EventFilters): boolean {
  const q = f.q?.trim().toLowerCase()
  if (q && !haystack(e).includes(q)) return false
  if (f.segment && !e.segments.some((s) => s.slug === f.segment)) return false
  if (f.region && e.region?.slug !== f.region) return false
  const m = resolveMonth(f.month)
  // Undated events belong to no month.
  if (m !== null && !(isDated(e) && monthIndex(e.startDate) === m)) return false
  if (f.ids && !f.ids.includes(e.id)) return false
  return true
}

export function filterEvents(events: Event[], f: EventFilters = {}): Event[] {
  return events.filter((e) => matchesFilters(e, f))
}

export function hasActiveFilters(f: EventFilters): boolean {
  return Boolean(f.q?.trim() || f.segment || f.region || resolveMonth(f.month) !== null || f.ids)
}

/**
 * Group events by start month, months in calendar order (reference `monthGrouped`).
 * Events with dates to be announced come last, in a group with `month: null`.
 */
export function groupByMonth(events: Event[]): { month: number | null; events: Event[] }[] {
  const by = new Map<number, Event[]>()
  const undated: Event[] = []
  for (const e of events) {
    if (!isDated(e)) {
      undated.push(e)
      continue
    }
    const m = monthIndex(e.startDate)
    const list = by.get(m)
    if (list) list.push(e)
    else by.set(m, [e])
  }
  const groups: { month: number | null; events: Event[] }[] = [...by.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([month, evs]) => ({ month, events: evs }))
  if (undated.length) groups.push({ month: null, events: undated })
  return groups
}
