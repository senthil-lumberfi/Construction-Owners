/** All of the visitor's saved events as one .ics file (spec §7e). */
import { getEvents, getVisitorRsvpEventIds } from '@/lib/data'
import { buildIcs, ICS_FILENAME } from '@/lib/ics'
import { getVisitorId } from '@/lib/visitor'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const visitorId = await getVisitorId()
  const ids = new Set(await getVisitorRsvpEventIds(visitorId === null ? null : String(visitorId)))
  const events = (await getEvents()).filter((e) => ids.has(e.id))
  return new Response(buildIcs(events, new URL(req.url).origin), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${ICS_FILENAME}"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
