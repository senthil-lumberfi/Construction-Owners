/**
 * Text helpers ported from design/reference-ui.html (`slug`, `place`, `fullPlace`,
 * `shortName`, `isPartner`). Client-safe.
 */
import type { Event } from './types'
import { joinParts } from './hasContent.ts'

type Placed = Pick<Event, 'city' | 'region' | 'venue'>

/** Reference `slug`: "Fort Worth" → "fort-worth", "A & B" → "a-and-b". */
export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/**
 * Key for matching names (segments, event types, cities): capitals, accents, spacing
 * and punctuation are ignored, and "&" equals "and". "Paving & Site" = "paving and site".
 */
export function nameKey(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Shown when neither the city nor the state is known yet. */
export const PLACE_TBA = 'Location to be announced'

/**
 * "Las Vegas, NV" or "Mississauga, ON, Canada"; "Florida" or "Ontario, Canada" while
 * the city is to be announced; "Location to be announced" when neither is known.
 */
export function place(e: Placed): string {
  const r = e.region
  const canada = r?.country === 'CA' && 'Canada'
  if (e.city) return joinParts([e.city.name, r?.code, canada])
  return r ? joinParts([r.name, canada]) : PLACE_TBA
}

/** Whether the city or at least the state is known. */
export function hasPlace(e: Placed): boolean {
  return Boolean(e.city || e.region)
}

/** Venue + place when the venue is known. */
export function fullPlace(e: Placed): string {
  return hasPlace(e) ? joinParts([e.venue, place(e)]) : e.venue || PLACE_TBA
}

/** Name without the trailing year, "Annual Conference & Exhibition" or a leading "The". */
export function shortName(e: Pick<Event, 'name'>): string {
  return e.name
    .replace(/\s*20\d\d$/, '')
    .replace(/ Annual Conference & Exhibition$/, '')
    .replace(/^The /, '')
}

export function isPartner(e: Pick<Event, 'partnerType'>): boolean {
  return e.partnerType === 'partner'
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`
}
