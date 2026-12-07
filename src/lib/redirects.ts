import 'server-only'

/**
 * Missing pages: follow a matching entry in the `redirects` collection (301/302,
 * added automatically when a slug changes) or show the 404 (spec §7f, §8).
 * A slug the other locale uses for an item listed here (e.g. the US slug of an
 * event that has its own Canada slug, under /ca) moves to this site's slug.
 */
import { notFound, permanentRedirect, redirect } from 'next/navigation'

import { getPayloadClient } from './cms'
import { PATH_SEGMENTS, docPath, type DocKind } from './locale-paths'
import { DEFAULT_LOCALE, type Locale } from './locales'
import { idsForSlug, pageFor, parseDocPath } from './locale-pages'
import { PLACEHOLDER_SLUG } from './static-params'

const KINDS = Object.keys(PATH_SEGMENTS[DEFAULT_LOCALE]) as DocKind[]
const isKind = (v: string): v is DocKind => (KINDS as string[]).includes(v)

type RedirectTo = {
  type?: 'reference' | 'custom' | null
  url?: string | null
  reference?: { relationTo: string; value: number | { slug?: string | null } } | null
}

/** Where a redirect leads; a document reference goes to its page on `locale`'s site. */
async function targetOf(to: RedirectTo | undefined, locale: Locale): Promise<string | null> {
  if (!to) return null
  if (to.type === 'custom') return to.url || null
  const ref = to.reference
  if (!ref || !isKind(ref.relationTo)) return null
  let slug = typeof ref.value === 'object' ? ref.value.slug : null
  if (!slug && typeof ref.value === 'number') {
    const payload = await getPayloadClient()
    const doc = await payload
      .findByID({ collection: ref.relationTo, id: ref.value, locale, depth: 0 })
      .catch(() => null)
    slug = doc?.slug ?? null
  }
  return slug ? docPath(ref.relationTo, slug, locale) : null
}

/**
 * `path` is the public path asked for, with the site's prefix (/ca/events/x);
 * `locale` is the site it belongs to.
 */
export async function redirectOrNotFound(path: string, locale: Locale): Promise<never> {
  const clean = '/' + path.replace(/^\/+|\/+$/g, '')
  // A site's build-time placeholder (see ./static-params): nothing to look up.
  if (clean.endsWith(`/${PLACEHOLDER_SLUG}`)) notFound()
  const payload = await getPayloadClient()
  const found = await payload.find({
    collection: 'redirects',
    where: { from: { in: [clean, `${clean}/`] } },
    limit: 1,
    depth: 1,
  })
  const doc = found.docs[0] as { to?: RedirectTo; type?: string } | undefined
  const target = await targetOf(doc?.to, locale)
  if (target && target !== clean) {
    if (doc?.type === '302') redirect(target)
    permanentRedirect(target)
  }
  // The other locale's slug of an item listed here: go to this site's slug.
  const asked = parseDocPath(clean)
  if (asked && asked.locale === locale && clean === docPath(asked.kind, asked.slug, locale)) {
    for (const id of await idsForSlug(asked.kind, asked.slug)) {
      const here = await pageFor(locale, asked.kind, id)
      if (here && here !== clean) permanentRedirect(here)
    }
  }
  notFound()
}
