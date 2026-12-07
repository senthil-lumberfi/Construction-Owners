/**
 * For the 404 page: is the missing item listed on another site? GET
 * /api/elsewhere?path=/states/ontario → { url: '/ca/provinces/ontario', locale: 'ca' }
 * or { url: null }. The 404 asks from the browser so the pages stay static.
 */
import { NextResponse, type NextRequest } from 'next/server'

import { LOCALE_CODES, type Locale } from '@/lib/locales'
import { idsForSlug, pageFor, parseDocPath } from '@/lib/locale-pages'

async function findElsewhere(path: string): Promise<{ url: string; locale: Locale } | null> {
  const doc = parseDocPath(path)
  if (!doc) return null
  const ids = await idsForSlug(doc.kind, doc.slug)
  for (const locale of LOCALE_CODES.filter((l) => l !== doc.locale)) {
    for (const id of ids) {
      const url = await pageFor(locale, doc.kind, id)
      if (url) return { url, locale }
    }
  }
  return null
}

export async function GET(req: NextRequest) {
  const found = await findElsewhere(req.nextUrl.searchParams.get('path') ?? '')
  return NextResponse.json(found ?? { url: null }, {
    headers: { 'Cache-Control': 'public, max-age=0, s-maxage=600' },
  })
}
