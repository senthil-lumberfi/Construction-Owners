/**
 * Every event any email on this device is going to, as one .ics file (spec §7e),
 * from both sites: each event links to the site its RSVP was made on (this site
 * when one of the device's RSVPs for it was made here). `?locale=ca` from the
 * Canada site.
 */
import { compareByDate } from '@/lib/dates'
import { getDeviceState } from '@/lib/attendance'
import { getEvents } from '@/lib/data'
import { buildIcs, ICS_FILENAME } from '@/lib/ics'
import { LOCALE_CODES, localeOfRequest, type Locale } from '@/lib/locales'
import type { Event } from '@/lib/types'
import { getDeviceVisitors } from '@/lib/visitor'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const { going, sites } = await getDeviceState(await getDeviceVisitors())
  const locale = localeOfRequest(req)
  const lists = new Map<Locale, Map<string, Event>>(
    await Promise.all(
      LOCALE_CODES.map(
        async (l) => [l, new Map((await getEvents(l)).map((e) => [e.id, e]))] as const,
      ),
    ),
  )
  const siteOf = new Map<Event, Locale>()
  const events: Event[] = []
  for (const id of going) {
    const made = Object.values(sites[id] ?? {})
    const order: Locale[] = [
      ...(made.includes(locale) ? [locale] : []),
      ...made,
      locale,
      ...LOCALE_CODES,
    ]
    const site = order.find((l) => lists.get(l)?.has(id))
    if (!site) continue
    const event = lists.get(site)!.get(id)!
    siteOf.set(event, site)
    events.push(event)
  }
  events.sort(compareByDate)
  return new Response(
    buildIcs(events, new URL(req.url).origin, locale, (e) => siteOf.get(e) ?? locale),
    {
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `attachment; filename="${ICS_FILENAME}"`,
        'Cache-Control': 'private, no-store',
      },
    },
  )
}
