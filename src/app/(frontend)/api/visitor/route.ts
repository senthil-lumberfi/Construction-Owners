/**
 * The device's server-side state for the browser: the profile to prefill the RSVP
 * popup (from the newest RSVP on this device), which device emails are going to
 * which events (masked emails only), live going counts per event, and whether
 * they're signed in to the admin (shows the Insights link). Pages are statically
 * cached, so this fills in per-visitor details after hydration. `?locale=ca`: the
 * main segment comes back as its Canada slug, and the email opt-in is ticked only
 * after Canada consent.
 */
import { headers } from 'next/headers'

import { getDeviceState, getGoingCounts } from '@/lib/attendance'
import { getPayloadClient } from '@/lib/cms'
import { needsExpressConsent } from '@/lib/consent'
import { localeOfRequest } from '@/lib/locales'
import { getDeviceVisitors, getVisitorIds, setVisitorIds } from '@/lib/visitor'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const locale = localeOfRequest(req)
  const payload = await getPayloadClient()
  const ids = await getVisitorIds()
  const [visitors, counts, auth] = await Promise.all([
    getDeviceVisitors(ids),
    getGoingCounts(),
    payload.auth({ headers: await headers() }).catch(() => ({ user: null })),
  ])
  // Drop visitors deleted in the admin from the cookie.
  if (visitors.length !== ids.length) await setVisitorIds(visitors.map((v) => v.id))

  const { recentVisitorId, ...device } = await getDeviceState(visitors)
  const recent = visitors.find((v) => v.id === recentVisitorId) ?? null
  const segment =
    recent?.mainSegment != null
      ? await payload
          .findByID({ collection: 'segments', id: Number(recent.mainSegment), locale, depth: 0 })
          .then((s) => s.slug)
          .catch(() => '')
      : ''
  const body = {
    profile: recent
      ? {
          fullName: recent.fullName,
          email: recent.email,
          company: recent.company,
          role: recent.role,
          fieldEmployees: recent.fieldEmployees,
          mainSegment: segment,
          // Canada (CASL): ticked only when they gave consent on the Canada site.
          emailOptIn:
            Boolean(recent.emailOptIn) &&
            (!needsExpressConsent(locale) || Boolean(recent.optInConsentAt)),
        }
      : null,
    ...device,
    counts,
    staff: Boolean(auth.user),
  }
  return Response.json(body, { headers: { 'Cache-Control': 'private, no-store' } })
}
