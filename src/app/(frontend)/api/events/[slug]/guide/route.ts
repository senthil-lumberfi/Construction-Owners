/**
 * Planning guide PDF (spec §7b). Needs the visitor cookie (the browser opens the
 * profile dialog first) and records a guide-downloads row. Serves the event's
 * uploaded PDF when there is one, otherwise the automatic guide. `?locale=ca` for
 * the Canada site's event and wording (the download row keeps the site). Errors are
 * message keys (messages `errors`).
 */
import { getPayloadClient } from '@/lib/cms'
import { getEventBySlug, getSiteSettings } from '@/lib/data'
import { guidePdfFilename, renderGuidePdf } from '@/lib/guide-pdf'
import { localeOfRequest } from '@/lib/locales'
import { getCurrentVisitor } from '@/lib/visitor'

export const dynamic = 'force-dynamic'

export async function GET(req: Request, ctx: RouteContext<'/api/events/[slug]/guide'>) {
  const visitor = await getCurrentVisitor()
  if (!visitor) return Response.json({ error: 'needProfile' }, { status: 401 })
  const { slug } = await ctx.params
  const locale = localeOfRequest(req)
  const event = await getEventBySlug(locale, slug)
  if (!event) return Response.json({ error: 'eventGone' }, { status: 404 })

  const payload = await getPayloadClient()
  await payload.create({
    collection: 'guide-downloads',
    data: { visitor: visitor.id, event: Number(event.id), locale },
  })

  // An uploaded PDF replaces the automatic guide.
  if (event.guidePdf) {
    return new Response(null, {
      status: 302,
      headers: {
        Location: new URL(event.guidePdf.url, req.url).toString(),
        'Cache-Control': 'private, no-store',
      },
    })
  }

  const pdf = await renderGuidePdf({
    event,
    copy: (await getSiteSettings(locale)).planningGuide,
    preparedFor: { name: visitor.fullName, company: visitor.company },
  })

  return new Response(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${guidePdfFilename(event)}"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
