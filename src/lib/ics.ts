/**
 * One .ics file with all-day entries for the visitor's events (reference `#ics`
 * handler). Client-safe. Phase 2 serves the same content from a route (§7e).
 */
import { addDays, isDated } from './dates.ts'
import { fullPlace } from './format.ts'
import type { Event } from './types'

const day = (s: string) => s.replace(/-/g, '')
const text = (s: string) =>
  s
    .replace(/\\/g, '\\\\')
    .replace(/([,;])/g, '\\$1')
    .replace(/\n/g, '\\n')

export const ICS_FILENAME = 'my-2027-construction-events.ics'

/** Events with dates to be announced are left out until they have dates. */
export function buildIcs(events: Event[], origin = ''): string {
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d+Z$/, 'Z')
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Construction Owners//Events 2027//EN',
    'CALSCALE:GREGORIAN',
    ...events.filter(isDated).flatMap((e) => [
      'BEGIN:VEVENT',
      `UID:${e.slug}@co-events-2027`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${day(e.startDate)}`,
      // DTEND is exclusive for all-day events.
      `DTEND;VALUE=DATE:${day(addDays(e.endDate, 1))}`,
      `SUMMARY:${text(e.name)}`,
      `LOCATION:${text(fullPlace(e))}`,
      ...(origin ? [`URL:${origin}/events/${e.slug}`] : []),
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
  ].join('\r\n')
}
