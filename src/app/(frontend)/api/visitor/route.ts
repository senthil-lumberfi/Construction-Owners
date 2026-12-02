/**
 * The visitor's server-side state for the browser: profile, the events they're
 * going to, live going counts per event, and whether they're signed in to the
 * admin (shows the Insights link). Pages are statically cached, so this fills in
 * per-visitor details after hydration.
 */
import { headers } from 'next/headers'

import { getGoingCounts, getRsvpEventIds } from '@/lib/attendance'
import { getPayloadClient } from '@/lib/cms'
import { getCurrentVisitor } from '@/lib/visitor'

export const dynamic = 'force-dynamic'

export async function GET() {
  const payload = await getPayloadClient()
  const [visitor, counts, auth] = await Promise.all([
    getCurrentVisitor(),
    getGoingCounts(),
    payload.auth({ headers: await headers() }).catch(() => ({ user: null })),
  ])
  const segment =
    visitor?.mainSegment != null
      ? await payload
          .findByID({ collection: 'segments', id: Number(visitor.mainSegment), depth: 0 })
          .then((s) => s.slug)
          .catch(() => '')
      : ''
  const body = {
    profile: visitor
      ? {
          fullName: visitor.fullName,
          email: visitor.email,
          company: visitor.company,
          role: visitor.role,
          fieldEmployees: visitor.fieldEmployees,
          mainSegment: segment,
          emailOptIn: Boolean(visitor.emailOptIn),
        }
      : null,
    going: visitor ? await getRsvpEventIds(visitor.id) : [],
    counts,
    staff: Boolean(auth.user),
  }
  return Response.json(body, { headers: { 'Cache-Control': 'private, no-store' } })
}
