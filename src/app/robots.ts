/** robots.txt (spec §8). */
import type { MetadataRoute } from 'next'

import { siteUrl } from '@/lib/site-url'

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl()
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin',
          '/my-events',
          '/api/',
          '/unsubscribe',
          '/ca/my-events',
          '/ca/unsubscribe',
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  }
}
