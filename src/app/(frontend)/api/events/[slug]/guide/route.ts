/**
 * Event guide (Events → Event guide; spec §7b). Needs the visitor cookie (the browser
 * opens the profile dialog first) and records a guide-downloads row (Insights). The
 * browser opens the guide in a new tab itself (src/components/event/useDownloads);
 * this also returns its address: { url }, the uploaded PDF or the external link.
 * `?locale=ca` for the Canada site's event (the download row keeps the site). Errors
 * are message keys (messages `errors`).
 */
import { getPayloadClient } from '@/lib/cms'
import { getEventBySlug } from '@/lib/data'
import { localeOfRequest } from '@/lib/locales'
import { getCurrentVisitor } from '@/lib/visitor'

export const dynamic = 'force-dynamic'

export async function POST(req: Request, ctx: RouteContext<'/api/events/[slug]/guide'>) {
  const visitor = await getCurrentVisitor()
  if (!visitor) return Response.json({ error: 'needProfile' }, { status: 401 })
  const { slug } = await ctx.params
  const locale = localeOfRequest(req)
  const event = await getEventBySlug(locale, slug)
  if (!event) return Response.json({ error: 'eventGone' }, { status: 404 })
  if (!event.guide) return Response.json({ error: 'noGuide' }, { status: 404 })

  const payload = await getPayloadClient()
  await payload.create({
    collection: 'guide-downloads',
    data: { visitor: visitor.id, event: Number(event.id), locale },
  })

  return Response.json(
    { url: new URL(event.guide.url, req.url).toString() },
    { headers: { 'Cache-Control': 'private, no-store' } },
  )
}
