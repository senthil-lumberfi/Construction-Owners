/**
 * Locale routing (next-intl): the US site keeps today's URLs with no prefix, the
 * Canada site lives under /ca. Only "states" changes its wording (/ca/provinces).
 *
 * - No automatic redirects: the locale comes from the URL only (no Accept-Language or
 *   cookie detection), so search engines and bots always get the page they asked for.
 * - No Link header: hreflang needs per-item slugs and availability, handled in the page.
 */
import { defineRouting } from 'next-intl/routing'

import { DEFAULT_LOCALE, LOCALE_CODES } from '@/lib/locales'

export const routing = defineRouting({
  locales: LOCALE_CODES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: 'as-needed',
  localeDetection: false,
  localeCookie: false,
  alternateLinks: false,
  pathnames: {
    '/': '/',
    '/events': '/events',
    '/events/[slug]': '/events/[slug]',
    '/segments/[slug]': '/segments/[slug]',
    '/states/[slug]': { us: '/states/[slug]', ca: '/provinces/[slug]' },
    '/cities/[slug]': '/cities/[slug]',
    '/months/[month]': '/months/[month]',
    '/guides/[slug]': '/guides/[slug]',
    '/privacy-policy': '/privacy-policy',
    '/calendar': '/calendar',
    '/my-events': '/my-events',
    '/unsubscribe': '/unsubscribe',
  },
})
