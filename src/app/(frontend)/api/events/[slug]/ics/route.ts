/** One event as an .ics file (spec §7e). `?locale=ca` for the Canada site's event. */
import { getEventBySlug } from '@/lib/data'
import { isDated } from '@/lib/dates'
import { buildIcs } from '@/lib/ics'
import { localeOfRequest } from '@/lib/locales'

export async function GET(req: Request, ctx: RouteContext<'/api/events/[slug]/ics'>) {
  const { slug } = await ctx.params
  const locale = localeOfRequest(req)
  const event = await getEventBySlug(locale, slug)
  // No calendar file until the dates are announced.
  if (!event || !isDated(event)) return new Response('Not found', { status: 404 })
  return new Response(buildIcs([event], new URL(req.url).origin, locale), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${event.slug}.ics"`,
      'Cache-Control': 'public, max-age=0, s-maxage=3600',
    },
  })
}
