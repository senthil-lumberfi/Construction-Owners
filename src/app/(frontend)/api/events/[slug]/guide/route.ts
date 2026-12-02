/**
 * Planning guide PDF (spec §7b). Needs the visitor cookie (the browser opens the
 * profile dialog first) and records a guide-downloads row.
 */
import { getPayloadClient } from '@/lib/cms'
import { getEventBySlug, getRelatedEvents, getSponsor } from '@/lib/data'
import { guidePdfFilename, renderGuidePdf } from '@/lib/guide-pdf'
import { siteUrl } from '@/lib/site-url'
import { getCurrentVisitor } from '@/lib/visitor'

export const dynamic = 'force-dynamic'

export async function GET(req: Request, ctx: RouteContext<'/api/events/[slug]/guide'>) {
  const visitor = await getCurrentVisitor()
  if (!visitor) return Response.json({ error: 'Tell us who you are first.' }, { status: 401 })
  const { slug } = await ctx.params
  const event = await getEventBySlug(slug)
  if (!event) return Response.json({ error: 'This event is no longer available.' }, { status: 404 })

  const [related, sponsor] = await Promise.all([
    getRelatedEvents(event, 4),
    getSponsor('event-sidebar'),
  ])
  const pdf = await renderGuidePdf({
    event,
    related,
    sponsor,
    preparedFor: { name: visitor.fullName, company: visitor.company },
    siteUrl: siteUrl(req),
  })

  const payload = await getPayloadClient()
  await payload.create({
    collection: 'guide-downloads',
    data: { visitor: visitor.id, event: Number(event.id) },
  })

  return new Response(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${guidePdfFilename(event)}"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
