/**
 * Breadcrumb trails. The visible trail (src/components/Breadcrumbs) and the
 * BreadcrumbList structured data are both built from getBreadcrumbs(), so they
 * always match. Pure and client-safe.
 */
import { localizePath } from './locale-paths.ts'
import { DEFAULT_LOCALE, type Locale } from './locales.ts'
import { routesFor } from './routes.ts'

export type { Locale }

type IndexPage = 'events' | 'segments' | 'states' | 'cities' | 'guides' | 'calendar'

const US = routesFor(DEFAULT_LOCALE)

/**
 * Listing pages a middle crumb could link to (US paths), and whether they exist. A crumb is
 * left out while its page doesn't exist (a unit test keeps this in step with
 * src/app/(frontend)).
 */
export const INDEX_PAGES: Record<IndexPage, { path: string; exists: boolean }> = {
  events: { path: US.events(), exists: true },
  segments: { path: '/segments', exists: false },
  states: { path: '/states', exists: false },
  cities: { path: '/cities', exists: false },
  guides: { path: '/guides', exists: false },
  calendar: { path: US.calendar(), exists: true },
}

/** Crumb names per locale (path prefixes come from src/lib/locales.ts). */
type Named = IndexPage | 'home' | 'myEvents' | 'submitEvent' | 'mediaPartner'
const LABELS: Record<Locale, Record<Named, string>> = {
  us: {
    home: 'Home',
    events: 'Events',
    segments: 'Segments',
    states: 'States',
    cities: 'Cities',
    guides: 'Guides',
    calendar: 'Calendar',
    myEvents: 'My events',
    submitEvent: 'Submit your event',
    mediaPartner: 'Become a media partner',
  },
  ca: {
    home: 'Home',
    events: 'Events',
    segments: 'Segments',
    states: 'Provinces',
    cities: 'Cities',
    guides: 'Guides',
    calendar: 'Calendar',
    myEvents: 'My events',
    submitEvent: 'Submit your event',
    mediaPartner: 'Become a media partner',
  },
}

/** One crumb. `url` is a site path in the locale (e.g. /events/world-of-concrete). */
export interface Crumb {
  name: string
  url: string
}

/** What each page type needs; names come from the locale's own content. */
export interface BreadcrumbDocs {
  home: undefined
  events: undefined
  calendar: undefined
  myEvents: undefined
  submitEvent: undefined
  mediaPartner: undefined
  notFound: undefined
  unsubscribe: undefined
  event: { name: string; slug: string }
  segment: { label: string; slug: string }
  state: { name: string; slug: string }
  city: { name: string; slug: string; region: { name: string; slug: string } }
  month: { name: string; slug: string; year: number }
  guide: { title: string; slug: string }
}
export type PageType = keyof BreadcrumbDocs

type Args<T extends PageType> = BreadcrumbDocs[T] extends undefined
  ? [doc?: undefined, locale?: Locale]
  : [doc: BreadcrumbDocs[T], locale?: Locale]

/** The trail for a page, Home first and the page itself last; [] for pages without one. */
export function getBreadcrumbs<T extends PageType>(pageType: T, ...args: Args<T>): Crumb[] {
  const [doc, locale = DEFAULT_LOCALE] = args as [BreadcrumbDocs[PageType], Locale | undefined]
  const routes = routesFor(locale)
  const labels = LABELS[locale]
  const crumb = (name: string, url: string): Crumb => ({ name: name.trim(), url })
  const index = (page: IndexPage): Crumb[] =>
    INDEX_PAGES[page].exists
      ? [crumb(labels[page], localizePath(INDEX_PAGES[page].path, locale))]
      : []
  const trail = (...rest: Crumb[]) => [crumb(labels.home, routes.home()), ...rest]

  switch (pageType) {
    case 'events':
      return trail(crumb(labels.events, routes.events()))
    case 'calendar':
      return trail(crumb(labels.calendar, routes.calendar()))
    case 'myEvents':
      return trail(crumb(labels.myEvents, routes.myEvents()))
    case 'submitEvent':
      return trail(crumb(labels.submitEvent, routes.submitEvent()))
    case 'mediaPartner':
      return trail(crumb(labels.mediaPartner, routes.mediaPartner()))
    case 'event': {
      const d = doc as BreadcrumbDocs['event']
      return trail(...index('events'), crumb(d.name, routes.event(d.slug)))
    }
    case 'segment': {
      const d = doc as BreadcrumbDocs['segment']
      return trail(...index('segments'), crumb(d.label, routes.segment(d.slug)))
    }
    case 'state': {
      const d = doc as BreadcrumbDocs['state']
      return trail(...index('states'), crumb(d.name, routes.region(d.slug)))
    }
    case 'city': {
      const d = doc as BreadcrumbDocs['city']
      return trail(
        crumb(d.region.name, routes.region(d.region.slug)),
        crumb(d.name, routes.city(d.slug)),
      )
    }
    case 'month': {
      const d = doc as BreadcrumbDocs['month']
      return trail(...index('calendar'), crumb(`${d.name} ${d.year}`, routes.month(d.slug)))
    }
    case 'guide': {
      const d = doc as BreadcrumbDocs['guide']
      return trail(...index('guides'), crumb(d.title, routes.guide(d.slug)))
    }
    default:
      // Home, 404, unsubscribe: no trail.
      return []
  }
}

/** Absolute URL for a site path, matching the canonical tags (home has no trailing slash). */
export function absoluteUrl(path: string, base: string): string {
  const origin = base.replace(/\/+$/, '')
  const clean = path.split(/[?#]/)[0]
  return clean === '/' ? origin : `${origin}${clean.replace(/\/+$/, '')}`
}

/** schema.org BreadcrumbList for a trail, or null when there's no trail. */
export function breadcrumbListJsonLd(crumbs: Crumb[], base: string) {
  if (crumbs.length < 2) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.url, base),
    })),
  }
}
