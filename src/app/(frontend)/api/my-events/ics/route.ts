/**
 * Every event any email on this device is going to, as one .ics file (spec §7e).
 * `?locale=ca` from the Canada site: its events and links.
 */
import { getDeviceState } from '@/lib/attendance'
import { getEvents } from '@/lib/data'
import { buildIcs, ICS_FILENAME } from '@/lib/ics'
import { localeOfRequest } from '@/lib/locales'
import { getDeviceVisitors } from '@/lib/visitor'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const { going } = await getDeviceState(await getDeviceVisitors())
  const ids = new Set(going)
  const locale = localeOfRequest(req)
  const events = (await getEvents(locale)).filter((e) => ids.has(e.id))
  return new Response(buildIcs(events, new URL(req.url).origin, locale), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${ICS_FILENAME}"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
