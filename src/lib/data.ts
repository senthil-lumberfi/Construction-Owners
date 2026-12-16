import 'server-only'

/**
 * Data access layer (spec §6). Every page reads through this module and never
 * talks to Payload directly.
 *
 * Backed by Payload's Local API (src/lib/cms.ts loads one snapshot per request and
 * locale). Every function takes the site's locale first and only returns what is
 * available on that site. Only published events are returned; guides, counts and
 * pages only see those.
 */
import { cache } from 'react'

import { MON, MONTHS, MONTH_SLUGS } from '@/data/options'

import { getEventGoingSummary } from './attendance'
import { homepageSpot, isScheduled } from './banners'
import { loadSnapshot } from './cms'
import { columnItems, type AutoColumnKey } from './nav'
import { DEFAULT_LOCALE, type Locale } from './locales'

import { compareByDate, isDated, monthIndex, todayISO } from './dates'
import { filterEvents, resolveMonth } from './filters'
import { resolveGuideItems } from './guides'
import { routesFor } from './routes'
import { PRIVACY_SLUG } from './site-pages'
import type {
  CalendarRow,
  City,
  Event,
  EventFilters,
  FooterData,
  GoingSummary,
  Guide,
  HomeData,
  ID,
  MonthCount,
  PageSeo,
  Region,
  Segment,
  SitePage,
  SiteSettings,
  Banner,
  HomepageSpot,
  WithCount,
} from './types'

const db = loadSnapshot

const publishedEvents = cache(async (locale: Locale): Promise<Event[]> => (await db(locale)).events)

/* ---------------- events ---------------- */

/** Published events sorted by start date, optionally filtered (All events page). */
export const getEvents = cache(
  async (locale: Locale, filters: EventFilters = {}): Promise<Event[]> =>
    filterEvents(await publishedEvents(locale), filters),
)

export const getEventBySlug = cache(async (locale: Locale, slug: string): Promise<Event | null> => {
  return (await publishedEvents(locale)).find((e) => e.slug === slug) ?? null
})

/** Events not yet over, soonest first (home "Coming up next"); undated ones are left out. */
export async function getUpcomingEvents(
  locale: Locale,
  limit = 6,
  today = todayISO(),
): Promise<Event[]> {
  return (await publishedEvents(locale))
    .filter((e) => isDated(e) && e.endDate >= today)
    .slice(0, limit)
}

export const getEventsBySegment = cache(
  async (locale: Locale, slug: string): Promise<{ segment: Segment; events: Event[] } | null> => {
    const segment = (await db(locale)).segments.find((s) => s.slug === slug && s.available)
    if (!segment) return null
    // Listed on the page of every segment it has, not just the main one.
    const events = (await publishedEvents(locale)).filter((e) =>
      e.segments.some((s) => s.id === segment.id),
    )
    return { segment, events }
  },
)

/** State/province page. Null when the region is unknown or has no published events. */
export const getEventsByRegion = cache(
  async (
    locale: Locale,
    slug: string,
  ): Promise<{ region: Region; events: Event[]; cities: City[] } | null> => {
    const region = (await db(locale)).regions.find((r) => r.slug === slug && r.available)
    if (!region) return null
    const events = (await publishedEvents(locale)).filter((e) => e.region?.id === region.id)
    if (!events.length) return null
    const cities = [
      ...new Map(events.flatMap((e) => (e.city ? [[e.city.id, e.city] as const] : []))).values(),
    ].filter((c) => c.available)
    return { region, events, cities }
  },
)

/** City page. Null when the city is unknown or has no published events. */
export const getEventsByCity = cache(
  async (locale: Locale, slug: string): Promise<{ city: City; events: Event[] } | null> => {
    const city = (await db(locale)).cities.find((c) => c.slug === slug && c.available)
    if (!city) return null
    const events = (await publishedEvents(locale)).filter((e) => e.city?.id === city.id)
    if (!events.length) return null
    return { city, events }
  },
)

/** Month page; accepts "january" or a 0-based index. Null for an invalid month. */
export const getEventsByMonth = cache(
  async (
    locale: Locale,
    month: string | number,
  ): Promise<{ month: MonthCount; events: Event[] } | null> => {
    const index = resolveMonth(month)
    if (index === null) return null
    // Undated events stay off month pages until they have dates.
    const events = (await publishedEvents(locale)).filter(
      (e) => isDated(e) && monthIndex(e.startDate) === index,
    )
    return { month: monthInfo(index, events.length), events }
  },
)

/** Same segment, excluding the event itself (reference: up to 6). */
export async function getRelatedEvents(locale: Locale, event: Event, limit = 6): Promise<Event[]> {
  return (await publishedEvents(locale))
    .filter((e) => e.segment.id === event.segment.id && e.id !== event.id)
    .slice(0, limit)
}

/**
 * Calendar rows: one per main segment with published events, in sort order, events by
 * date. Rows group by segment even where the segment itself has no page on this site.
 * Events with dates to be announced aren't on the calendar.
 */
export const getCalendarEvents = cache(async (locale: Locale): Promise<CalendarRow[]> => {
  const events = (await publishedEvents(locale)).filter(isDated)
  return [...(await db(locale)).segments]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((segment) => ({
      segment,
      events: events.filter((e) => e.segment.id === segment.id),
    }))
    .filter((row) => row.events.length > 0)
})

/* ---------------- guides ---------------- */

/** Guides with their numbered lists resolved against published events. */
export const getGuides = cache(async (locale: Locale): Promise<Guide[]> => {
  const events = await publishedEvents(locale)
  return (await db(locale)).guides.map((g) => ({
    ...g,
    items: resolveGuideItems(g.pinned, g.filter, events),
  }))
})

export const getGuide = cache(async (locale: Locale, slug: string): Promise<Guide | null> => {
  return (await getGuides(locale)).find((g) => g.slug === slug) ?? null
})

/** Guides that include the event ("Featured in" chips). */
export const getGuidesForEvent = cache(async (locale: Locale, eventId: ID): Promise<Guide[]> => {
  return (await getGuides(locale)).filter((g) => g.items.some((it) => it.event.id === eventId))
})

/* ---------------- taxonomy ---------------- */

/** Segments with a page on this site, in sort order. */
export const getSegments = cache(async (locale: Locale): Promise<Segment[]> => {
  return (await db(locale)).segments
    .filter((s) => s.available)
    .sort((a, b) => a.sortOrder - b.sortOrder)
})

/** Every segment in sort order, with or without a page here (the profile's "main segment"). */
export const getAllSegments = cache(async (locale: Locale): Promise<Segment[]> => {
  return [...(await db(locale)).segments].sort((a, b) => a.sortOrder - b.sortOrder)
})

/** All segments in sort order with their published event counts (any of an event's segments). */
export const getSegmentsWithCounts = cache(
  async (locale: Locale): Promise<WithCount<Segment>[]> => {
    const events = await publishedEvents(locale)
    return (await getSegments(locale)).map((item) => ({
      item,
      count: events.filter((e) => e.segments.some((s) => s.id === item.id)).length,
    }))
  },
)

/** Regions with a page on this site that have published events, most first, then by name. */
export const getRegionsWithCounts = cache(async (locale: Locale): Promise<WithCount<Region>[]> => {
  const counts = new Map<ID, WithCount<Region>>()
  for (const e of await publishedEvents(locale)) {
    if (!e.region?.available) continue
    const c = counts.get(e.region.id)
    if (c) c.count++
    else counts.set(e.region.id, { item: e.region, count: 1 })
  }
  return [...counts.values()].sort(
    (a, b) => b.count - a.count || a.item.name.localeCompare(b.item.name),
  )
})

/** Cities with a page on this site that have published events, by name. */
export const getCitiesWithEvents = cache(async (locale: Locale): Promise<City[]> => {
  const cities = new Map<ID, City>()
  for (const e of await publishedEvents(locale))
    if (e.city?.available) cities.set(e.city.id, e.city)
  return [...cities.values()].sort((a, b) => a.name.localeCompare(b.name))
})

function monthInfo(index: number, count: number): MonthCount {
  return { index, name: MONTHS[index], short: MON[index], slug: MONTH_SLUGS[index], count }
}

/** Months that have at least one event starting in them, in calendar order. */
export const getMonthCounts = cache(async (locale: Locale): Promise<MonthCount[]> => {
  const counts = new Array<number>(12).fill(0)
  for (const e of await publishedEvents(locale)) if (isDated(e)) counts[monthIndex(e.startDate)]++
  return counts.map((n, i) => monthInfo(i, n)).filter((m) => m.count > 0)
})

/* ---------------- home, footer, sponsors, settings ---------------- */

/**
 * Banners live today (active and inside their dates), for the banner spots and
 * /api/banner-rotation. Dates are checked here, at render time (pages and the endpoint
 * refresh at least hourly), so scheduled banners start and stop without a save.
 */
export async function getLiveBanners(locale: Locale, today = todayISO()): Promise<Banner[]> {
  return (await db(locale)).banners.filter((b) => isScheduled(b, today))
}

/**
 * What the homepage banner spot shows today on one site (Home settings → Homepage
 * banner, in that site's locale: Canada inherits each field from the US).
 */
export async function getHomepageSpot(locale: Locale, today = todayISO()): Promise<HomepageSpot> {
  return homepageSpot((await db(locale)).home.homepageBanner, today)
}

export const getHomeData = cache(async (locale: Locale): Promise<HomeData> => {
  const events = await publishedEvents(locale)
  const { home } = await db(locale)
  const ids = new Set(events.map((e) => e.id))
  const featured = events
    .filter((e) => e.featured)
    .sort(
      (a, b) =>
        (a.featuredOrder ?? Infinity) - (b.featuredOrder ?? Infinity) || compareByDate(a, b),
    )
  const picked = home.heroEvent && ids.has(home.heroEvent.id) ? home.heroEvent : null
  // Canada (and later sites): when the hero event isn't on this site, the first
  // featured event that is takes its place. The US keeps its rule (no hero).
  const heroEvent = picked ?? (locale === DEFAULT_LOCALE ? null : (featured[0] ?? null))
  const guides = await getGuides(locale)

  const [segments, regions, months, upcoming] = await Promise.all([
    getSegmentsWithCounts(locale),
    getRegionsWithCounts(locale),
    getMonthCounts(locale),
    getUpcomingEvents(locale, 6),
  ])

  return {
    eventCount: events.length,
    hero: heroEvent ? { event: heroEvent, badge: home.heroBadge } : null,
    quickLinks: home.quickLinks,
    featured,
    copy: home.copy,
    top10: guides.find((g) => g.isHomepageTop10) ?? null,
    segments,
    upcoming,
    regions,
    months,
    showOn: home.showOn,
    runEvent: home.runEvent,
  }
})

/** Published events per id, from each event's ids (`idsOf`). */
function countBy(events: Event[], idsOf: (e: Event) => ID[]): Map<ID, number> {
  const counts = new Map<ID, number>()
  for (const e of events)
    for (const id of new Set(idsOf(e))) counts.set(id, (counts.get(id) ?? 0) + 1)
  return counts
}

const byName =
  <T>(name: (x: T) => string) =>
  (a: T, b: T) =>
    name(a).localeCompare(name(b), 'en')

/**
 * The footer's automatic columns as set up in "Navigation & footer": only items on this
 * site that lead somewhere (published events; a guide with events), then hidden,
 * pinned, sorted and cut there (src/lib/nav.ts `columnItems`). "Site order": guides and
 * segments by their sort order, states A–Z, cities with the homepage's featured cities
 * first, then A–Z.
 */
export const getFooterData = cache(async (locale: Locale): Promise<FooterData> => {
  const [guides, segments, events, snap] = await Promise.all([
    getGuides(locale),
    getSegments(locale),
    publishedEvents(locale),
    db(locale),
  ])
  const { nav, home } = snap
  const perSegment = countBy(events, (e) => e.segments.map((s) => s.id))
  const perRegion = countBy(events, (e) => (e.region ? [e.region.id] : []))
  const perCity = countBy(events, (e) => (e.city ? [e.city.id] : []))
  const column = <T extends { id: ID }>(
    key: AutoColumnKey,
    items: T[],
    name: (x: T) => string,
    count: (x: T) => number,
  ): T[] => {
    const listed = items
      .map((item) => ({ id: String(item.id), name: name(item), events: count(item), item }))
      .filter((i) => i.events > 0)
    return columnItems(listed, nav.autoColumns[key]).map((i) => i.item)
  }
  const featured = new Map(home.featuredCities.map((c, i) => [c.id, i]))
  const cities = snap.cities
    .filter((c) => c.available)
    .sort(byName((c) => c.name))
    .sort((a, b) => (featured.get(a.id) ?? featured.size) - (featured.get(b.id) ?? featured.size))
  return {
    // A guide with no events would open an empty list.
    guides: column(
      'guides',
      guides,
      (g) => g.linkLabel,
      (g) => g.items.length,
    ),
    segments: column(
      'segments',
      segments,
      (s) => s.label,
      (s) => perSegment.get(s.id) ?? 0,
    ),
    states: column(
      'states',
      snap.regions.filter((r) => r.available).sort(byName((r) => r.name)),
      (r) => r.name,
      (r) => perRegion.get(r.id) ?? 0,
    ),
    cities: column(
      'cities',
      cities,
      (c) => c.name,
      (c) => perCity.get(c.id) ?? 0,
    ),
    nav,
  }
})

/** Header links ("Navigation & footer"). */
export const getNavigation = cache(async (locale: Locale) => (await db(locale)).nav)

export const getSiteSettings = cache(
  async (locale: Locale): Promise<SiteSettings> => (await db(locale)).site,
)

export const getPageSeo = cache(async (locale: Locale, route: string): Promise<PageSeo | null> => {
  return (await db(locale)).pages.find((p) => p.route === route) ?? null
})

/* ---------------- content pages ---------------- */

/** Published content pages on this site (Content → Pages). */
export const getSitePages = cache(
  async (locale: Locale): Promise<SitePage[]> => (await db(locale)).sitePages,
)

export const getSitePage = cache(async (locale: Locale, slug: string): Promise<SitePage | null> => {
  return (await getSitePages(locale)).find((p) => p.slug === slug) ?? null
})

/** The privacy policy page's path on this site, or null while it isn't published here. */
export const getPrivacyPath = cache(async (locale: Locale): Promise<string | null> => {
  const page = await getSitePage(locale, PRIVACY_SLUG)
  return page ? routesFor(locale).page(page.slug) : null
})

export async function getSitePageSlugs(locale: Locale): Promise<string[]> {
  return (await getSitePages(locale)).map((p) => p.slug)
}

/* ---------------- attendance ---------------- */

/** "Who's going": total plus counts by role from the RSVPs; never names. */
export async function getGoingSummary(eventId: ID): Promise<GoingSummary> {
  return getEventGoingSummary(eventId)
}

/** Event ids the visitor said they're going to. */
/* ---------------- static params (generateStaticParams) ---------------- */

export async function getEventSlugs(locale: Locale): Promise<string[]> {
  return (await publishedEvents(locale)).map((e) => e.slug)
}

export async function getSegmentSlugs(locale: Locale): Promise<string[]> {
  return (await getSegments(locale)).map((s) => s.slug)
}

export async function getRegionSlugs(locale: Locale): Promise<string[]> {
  return (await getRegionsWithCounts(locale)).map((r) => r.item.slug)
}

export async function getCitySlugs(locale: Locale): Promise<string[]> {
  return (await getCitiesWithEvents(locale)).map((c) => c.slug)
}

export async function getGuideSlugs(locale: Locale): Promise<string[]> {
  return (await getGuides(locale)).map((g) => g.slug)
}

export async function getMonthSlugs(): Promise<string[]> {
  return MONTH_SLUGS
}
