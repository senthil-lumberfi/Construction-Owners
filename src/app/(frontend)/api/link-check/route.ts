/**
 * For the admin (staff only): does a typed internal path, such as a Home quick link,
 * lead somewhere on a site? GET /api/link-check?path=/cities/las-vegas&site=ca →
 * { ok: false, title: 'Las Vegas', noun: 'city', noPage: false }. Uses the same
 * rule as the homepage (sitePathFor), so the warning matches what the site shows.
 */
import { headers } from 'next/headers'
import { NextResponse, type NextRequest } from 'next/server'

import { isStaff } from '@/collections/shared'
import { availableCountries } from '@/lib/availability'
import { getPayloadClient } from '@/lib/cms'
import { idsForSlug, parseDocPath, sitePathFor } from '@/lib/locale-pages'
import { DEFAULT_LOCALE, countryOf, isLocale } from '@/lib/locales'
import { nounOf } from '@/lib/link-warning'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  if (!isStaff(user as { role?: string } | null)) {
    return NextResponse.json({ error: 'Staff only' }, { status: 403 })
  }
  const path = req.nextUrl.searchParams.get('path') ?? ''
  const site = req.nextUrl.searchParams.get('site') ?? ''
  if (!isLocale(site) || !path.startsWith('/')) return NextResponse.json({ ok: true })

  const doc = parseDocPath(path)
  if (!doc || (await sitePathFor(path, site))) return NextResponse.json({ ok: true })

  const [id] = await idsForSlug(doc.kind, doc.slug)
  const config = payload.collections[doc.kind].config
  const noun = nounOf(config.labels?.singular, doc.kind)
  if (!id) return NextResponse.json({ ok: false, title: path, noun, missing: true })
  const item = await payload.findByID({
    collection: doc.kind,
    id,
    locale: DEFAULT_LOCALE,
    depth: 0,
    draft: true,
    overrideAccess: true,
  })
  const titleField = config.admin?.useAsTitle ?? 'id'
  const title = String((item as unknown as Record<string, unknown>)[titleField] ?? path)
  const onSite = availableCountries(item.availableIn).includes(countryOf(site))
  return NextResponse.json({ ok: false, title, noun, noPage: onSite })
}
