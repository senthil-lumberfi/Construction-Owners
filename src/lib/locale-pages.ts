import 'server-only'

/**
 * Where a document has a page on each site. Used to send a visitor from a slug the
 * other locale uses to this site's slug, and to point a 404 at the other site
 * ("This is listed on our Canada site") when the item is available there.
 */
import { getPayloadClient } from './cms'
import {
  getCitiesWithEvents,
  getEvents,
  getGuides,
  getRegionsWithCounts,
  getSegments,
} from './data'
import { PATH_SEGMENTS, docPath, type DocKind } from './locale-paths'
import { DEFAULT_LOCALE, LOCALE_CODES, prefixOf, type Locale } from './locales'

/** IDs of the documents of `kind` that use `slug` in any locale (published or not). */
export async function idsForSlug(kind: DocKind, slug: string): Promise<string[]> {
  if (!slug) return []
  const payload = await getPayloadClient()
  const ids = new Set<string>()
  for (const locale of LOCALE_CODES) {
    const found = await payload.find({
      collection: kind,
      where: { slug: { equals: slug } },
      locale,
      fallbackLocale: false,
      depth: 0,
      pagination: false,
      select: {},
    })
    for (const d of found.docs) ids.add(String(d.id))
  }
  return [...ids]
}

/** The public path of document `id` on `locale`'s site, or null when it has no page there. */
export async function pageFor(locale: Locale, kind: DocKind, id: string): Promise<string | null> {
  const slug = await slugOn(locale, kind, id)
  return slug ? docPath(kind, slug, locale) : null
}

async function slugOn(locale: Locale, kind: DocKind, id: string): Promise<string | null> {
  switch (kind) {
    case 'events':
      return (await getEvents(locale)).find((e) => e.id === id)?.slug ?? null
    case 'segments':
      return (await getSegments(locale)).find((s) => s.id === id)?.slug ?? null
    case 'regions':
      return (await getRegionsWithCounts(locale)).find((r) => r.item.id === id)?.item.slug ?? null
    case 'cities':
      return (await getCitiesWithEvents(locale)).find((c) => c.id === id)?.slug ?? null
    case 'guides':
      return (await getGuides(locale)).find((g) => g.id === id)?.slug ?? null
  }
}

/**
 * A public path split into its site and document, e.g. /ca/provinces/ontario →
 * { locale: 'ca', kind: 'regions', slug: 'ontario' }. Either site's path word is
 * accepted (/provinces/ontario on the US site is a region too). Null for other pages.
 */
export function parseDocPath(path: string): { locale: Locale; kind: DocKind; slug: string } | null {
  const clean = '/' + path.split(/[?#]/)[0].replace(/^\/+|\/+$/g, '')
  const locale =
    LOCALE_CODES.find((l) => {
      const p = prefixOf(l)
      return p && (clean === p || clean.startsWith(`${p}/`))
    }) ?? DEFAULT_LOCALE
  const rest = clean.slice(prefixOf(locale).length).split('/').filter(Boolean)
  if (rest.length !== 2) return null
  const [word, raw] = rest
  let slug: string
  try {
    slug = decodeURIComponent(raw)
  } catch {
    return null
  }
  for (const l of LOCALE_CODES) {
    const words = PATH_SEGMENTS[l]
    const kind = (Object.keys(words) as DocKind[]).find((k) => words[k] === word)
    if (kind) return { locale, kind, slug }
  }
  return null
}
