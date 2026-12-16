/**
 * Public route builders per locale (spec §4a). Client-safe.
 *
 * `routesFor('us')` gives today's URLs; `routesFor('ca')` the Canada site's
 * (/ca/events/…, /ca/provinces/…). Pages get the locale from their [locale] param;
 * client components use `useRoutes()` from ./use-routes.
 */
import { PATH_SEGMENTS } from './locale-paths.ts'
import { prefixOf, type Locale } from './locales.ts'

export function routesFor(locale: Locale) {
  const p = prefixOf(locale)
  const seg = PATH_SEGMENTS[locale]
  return {
    home: () => p || '/',
    events: (q?: string) => `${p}/events${q ? `?q=${encodeURIComponent(q)}` : ''}`,
    event: (slug: string) => `${p}/${seg.events}/${slug}`,
    segment: (slug: string) => `${p}/${seg.segments}/${slug}`,
    region: (slug: string) => `${p}/${seg.regions}/${slug}`,
    city: (slug: string) => `${p}/${seg.cities}/${slug}`,
    month: (slug: string) => `${p}/months/${slug}`,
    guide: (slug: string) => `${p}/${seg.guides}/${slug}`,
    /** A content page (Content → Pages), e.g. /privacy-policy. */
    page: (slug: string) => `${p}/${slug}`,
    calendar: () => `${p}/calendar`,
    myEvents: () => `${p}/my-events`,
    unsubscribe: () => `${p}/unsubscribe`,
  }
}

export type Routes = ReturnType<typeof routesFor>
