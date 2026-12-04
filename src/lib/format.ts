/**
 * Text helpers ported from design/reference-ui.html (`slug`, `place`, `fullPlace`,
 * `shortName`, `isPartner`). Client-safe.
 */
import type { Event } from './types'
import { joinParts } from '@/lib/hasContent'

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

/** "Las Vegas, NV" or "Mississauga, ON, Canada". */
export function place(e: Placed): string {
  return joinParts([e.city.name, e.region.code, e.region.country === 'CA' && 'Canada'])
}

/** Venue + place when the venue is known. */
export function fullPlace(e: Placed): string {
  return joinParts([e.venue, place(e)])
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
