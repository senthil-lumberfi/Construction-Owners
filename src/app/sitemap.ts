/**
 * Sitemap (spec §8, Phase 4): every indexable page of both sites (src/lib/indexable),
 * lastModified from updatedAt. A page on both sites lists its other version as an
 * hreflang alternate (en-US, en-CA, x-default → US), the same links the page's
 * <head> carries.
 */
import type { MetadataRoute } from 'next'

import { absUrl, hreflangLinks, type LocalePaths } from '@/lib/hreflang'
import { indexablePages } from '@/lib/indexable'
import { LOCALE_CODES } from '@/lib/locales'
import { siteUrl } from '@/lib/site-url'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl()
  const maps = await Promise.all(LOCALE_CODES.map((l) => indexablePages(l)))
  const out: MetadataRoute.Sitemap = []
  maps.forEach((pages) => {
    for (const [key, page] of pages) {
      const paths: LocalePaths = {}
      LOCALE_CODES.forEach((l, i) => {
        const other = maps[i].get(key)
        if (other) paths[l] = other.path
      })
      out.push({
        url: absUrl(base, page.path),
        lastModified: page.lastModified,
        priority: page.priority,
        ...(Object.keys(paths).length > 1
          ? { alternates: { languages: hreflangLinks(paths, base) } }
          : {}),
      })
    }
  })
  return out
}
