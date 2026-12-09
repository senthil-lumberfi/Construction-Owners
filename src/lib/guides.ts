/**
 * Guide selection (live site `GUIDES[].filter` / `ranked`). Pure and client-safe,
 * shared by the Phase 1 data layer and the Phase 2 Payload queries.
 */
import type { Event, GuideFilter, GuideItem, GuidePin } from './types'

export const EMPTY_GUIDE_FILTER: GuideFilter = {
  segments: [],
  countries: [],
  regions: [],
  labor: 'any',
  formatContains: null,
  largeExpoOnly: false,
}

export function matchesGuideFilter(e: Event, f: GuideFilter): boolean {
  if (f.segments.length && !e.segments.some((s) => f.segments.includes(s.id))) return false
  // The country comes from the state or province; an event without one matches no country.
  if (f.countries.length && !(e.region && f.countries.includes(e.region.country))) return false
  if (f.regions.length && !(e.region && f.regions.includes(e.region.id))) return false
  if (f.labor === 'union' && !(/union/i.test(e.laborModel) && !/merit/i.test(e.laborModel)))
    return false
  if (f.labor === 'merit-shop' && !/merit/i.test(e.laborModel)) return false
  if (f.formatContains && !e.format.toLowerCase().includes(f.formatContains.toLowerCase()))
    return false
  if (f.largeExpoOnly && !/very large|large|exhibitors/i.test(e.exhibitFloor)) return false
  return true
}

/** A filter with no rules would list every event; treat it as "no filter". */
export function isEmptyGuideFilter(f: GuideFilter): boolean {
  return (
    !f.segments.length &&
    !f.countries.length &&
    !f.regions.length &&
    f.labor === 'any' &&
    !f.formatContains &&
    !f.largeExpoOnly
  )
}

/**
 * Pinned events (in the editor's order) win; otherwise every published event that
 * matches the filter, by date. `events` must be published events sorted by date.
 */
export function resolveGuideItems(
  pinned: GuidePin[],
  filter: GuideFilter,
  events: Event[],
): GuideItem[] {
  if (pinned.length) {
    const ids = new Set(events.map((e) => e.id))
    return pinned.filter((p) => ids.has(p.event.id)).map((p) => ({ event: p.event, why: p.why }))
  }
  if (isEmptyGuideFilter(filter)) return []
  return events.filter((e) => matchesGuideFilter(e, filter)).map((event) => ({ event, why: null }))
}
