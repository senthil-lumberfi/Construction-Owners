import 'server-only'

/**
 * Page metadata (spec §8): the custom SEO fields from Payload win, then the page's
 * auto template, then the site-settings defaults. Canonicals everywhere; `noindex`
 * is honored. The layout's title template adds "| Construction Owners Events".
 */
import type { Metadata } from 'next'

import { getSiteSettings } from './data'
import { langOf, type Locale } from './locales'
import { siteUrl } from './site-url'
import type { MediaRef, SeoFields } from './types'

export interface AutoSeo {
  /** The site the page belongs to (its settings and og:locale). */
  locale: Locale
  title: string
  description?: string | null
  /** Public path, e.g. /events/world-of-concrete */
  path: string
  image?: MediaRef | null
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
  const canonical = seo?.canonicalURL?.trim() || auto.path
  const image = seo?.image ?? auto.image ?? null
  const absolute = auto.absoluteTitle && !seo?.title?.trim()
  const ogTitle = absolute ? title : site.titleTemplate.replace('%s', title)

  return {
    title: absolute ? { absolute: title } : title,
    description,
    alternates: { canonical },
    robots: seo?.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: auto.type ?? 'website',
      locale: langOf(auto.locale).replace('-', '_'),
      siteName: site.siteName,
      title: ogTitle,
      description,
      url: canonical.startsWith('http') ? canonical : `${base}${canonical}`,
      ...(image
        ? {
            images: [
              {
                url: image.url,
                width: image.width ?? undefined,
                height: image.height ?? undefined,
                alt: image.alt,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: ogTitle,
      description,
      ...(image ? { images: [image.url] } : {}),
    },
  }
}

/** True when a page may be listed in the sitemap. */
export const inSitemap = (seo: SeoFields | null | undefined) =>
  !seo?.noindex && seo?.includeInSitemap !== false
