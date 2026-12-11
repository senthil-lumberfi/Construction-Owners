import 'server-only'

/**
 * Page metadata (spec §8, Phase 4): the custom SEO fields from Payload win, then the
 * page's auto template, then the site-settings defaults, all in the page's locale.
 *
 * - Canonical: absolute (site URL helper, never localhost); a custom one wins.
 * - hreflang: en-US / en-CA / x-default when the page is on both sites, only its own
 *   tag when it's on one (src/lib/hreflang, the same pairs as the sitemap). Left out
 *   for pages kept out of search or with a custom canonical.
 * - Preview image: the uploaded SEO image, else a card with the page title in its
 *   site's language (src/lib/og-card). Events draw their own (opengraph-image).
 *
 * The layout's title template adds "| Construction Owners Events".
 */
import type { Metadata } from 'next'

import { getSiteSettings } from './data'
import { absUrl, hreflangLinks } from './hreflang'
import { alternatesFor } from './indexable'
import { langOf, type Locale } from './locales'
import { ogCardPath } from './og-card'
import { siteUrl } from './site-url'
import type { SeoFields } from './types'
import type { MediaRef } from './types'

export interface AutoSeo {
  /** The site the page belongs to (its settings and og:locale). */
  locale: Locale
  title: string
  description?: string | null
  /** Public path, e.g. /events/world-of-concrete */
  path: string
  /** The page's key in src/lib/indexable (pairs it with the other site); none: no hreflang. */
  key?: string
  image?: MediaRef | null
  /** The route has its own opengraph-image file (it wins over metadata images). */
  fileImage?: boolean
  /** Use the title as is, without the site title template (home page). */
  absoluteTitle?: boolean
  type?: 'website' | 'article'
}

const clip = (s: string, n = 160) => {
  const t = s.replace(/\s+/g, ' ').trim()
  return t.length <= n ? t : t.slice(0, n - 1).replace(/\s\S*$/, '') + '…'
}

export async function resolveSeo(
  seo: SeoFields | null | undefined,
  auto: AutoSeo,
): Promise<Metadata> {
  const site = await getSiteSettings(auto.locale)
  const base = siteUrl()
  const title = seo?.title?.trim() || auto.title
  const description = clip(
    seo?.description?.trim() || auto.description?.trim() || site.defaultDescription,
  )
  const own = absUrl(base, auto.path)
  const custom = seo?.canonicalURL?.trim()
  const canonical = custom ? absUrl(base, custom) : own
  const paths =
    auto.key && canonical === own && !seo?.noindex
      ? await alternatesFor(auto.key, auto.locale)
      : null
  const languages = paths ? hreflangLinks(paths, base) : null
  const image = seo?.image ?? auto.image ?? null
  const absolute = auto.absoluteTitle && !seo?.title?.trim()
  const ogTitle = absolute ? title : site.titleTemplate.replace('%s', title)
  const images = image
    ? [
        {
          url: image.url,
          width: image.width ?? undefined,
          height: image.height ?? undefined,
          // Alt text is optional: the page title stands in.
          alt: image.alt?.trim() || title,
        },
      ]
    : auto.fileImage
      ? undefined
      : [
          {
            url: absUrl(base, ogCardPath(auto.locale, title)),
            width: 1200,
            height: 630,
            alt: title,
          },
        ]

  return {
    title: absolute ? { absolute: title } : title,
    description,
    alternates: { canonical, ...(languages ? { languages } : {}) },
    robots: seo?.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: auto.type ?? 'website',
      locale: langOf(auto.locale).replace('-', '_'),
      siteName: site.siteName,
      title: ogTitle,
      description,
      url: canonical,
      ...(images ? { images } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: ogTitle,
      description,
      ...(images ? { images: images.map((i) => i.url) } : {}),
    },
  }
}
