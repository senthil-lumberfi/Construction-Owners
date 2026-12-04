/** Every event any email on this device is going to, as one .ics file (spec §7e). */
import { getDeviceState } from '@/lib/attendance'
import { getEvents } from '@/lib/data'
import { buildIcs, ICS_FILENAME } from '@/lib/ics'
import { getDeviceVisitors } from '@/lib/visitor'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const { going } = await getDeviceState(await getDeviceVisitors())
  const ids = new Set(going)
  const events = (await getEvents()).filter((e) => ids.has(e.id))
  return new Response(buildIcs(events, new URL(req.url).origin), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${ICS_FILENAME}"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
