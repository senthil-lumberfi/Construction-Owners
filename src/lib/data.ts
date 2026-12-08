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
import { homeSpotBanners, isScheduled } from './banners'
import { loadSnapshot } from './cms'
import { DEFAULT_LOCALE, type Locale } from './locales'

import { monthIndex, todayISO } from './dates'
import { filterEvents, resolveMonth } from './filters'
import { resolveGuideItems } from './guides'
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
  SiteSettings,
  Banner,
  HomeSpotBanners,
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

/** Events starting on or after today's date, soonest first (home "Coming up next"). */
export async function getUpcomingEvents(
  locale: Locale,
  limit = 6,
  today = todayISO(),
): Promise<Event[]> {
  return (await publishedEvents(locale)).filter((e) => e.endDate >= today).slice(0, limit)
}

export const getEventsBySegment = cache(
  async (locale: Locale, slug: string): Promise<{ segment: Segment; events: Event[] } | null> => {
    const segment = (await db(locale)).segments.find((s) => s.slug === slug && s.available)
    if (!segment) return null
    const events = (await publishedEvents(locale)).filter((e) => e.segment.id === segment.id)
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
    const events = (await publishedEvents(locale)).filter((e) => e.region.id === region.id)
    if (!events.length) return null
    const cities = [...new Map(events.map((e) => [e.city.id, e.city])).values()].filter(
      (c) => c.available,
    )
    return { region, events, cities }
  },
)

/** City page. Null when the city is unknown or has no published events. */
export const getEventsByCity = cache(
  async (locale: Locale, slug: string): Promise<{ city: City; events: Event[] } | null> => {
    const city = (await db(locale)).cities.find((c) => c.slug === slug && c.available)
    if (!city) return null
    const events = (await publishedEvents(locale)).filter((e) => e.city.id === city.id)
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
    const events = (await publishedEvents(locale)).filter((e) => monthIndex(e.startDate) === index)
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
 * Calendar rows: one per segment with published events, in sort order, events by date.
 * Rows group by segment even where the segment itself has no page on this site.
 */
export const getCalendarEvents = cache(async (locale: Locale): Promise<CalendarRow[]> => {
  const events = await publishedEvents(locale)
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

/** All segments in sort order with their published event counts (zero included). */
export const getSegmentsWithCounts = cache(
  async (locale: Locale): Promise<WithCount<Segment>[]> => {
    const events = await publishedEvents(locale)
    return (await getSegments(locale)).map((item) => ({
      item,
      count: events.filter((e) => e.segment.id === item.id).length,
    }))
  },
)

/** Regions with a page on this site that have published events, most first, then by name. */
export const getRegionsWithCounts = cache(async (locale: Locale): Promise<WithCount<Region>[]> => {
  const counts = new Map<ID, WithCount<Region>>()
  for (const e of await publishedEvents(locale)) {
    if (!e.region.available) continue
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
  for (const e of await publishedEvents(locale)) if (e.city.available) cities.set(e.city.id, e.city)
  return [...cities.values()].sort((a, b) => a.name.localeCompare(b.name))
})

function monthInfo(index: number, count: number): MonthCount {
  return { index, name: MONTHS[index], short: MON[index], slug: MONTH_SLUGS[index], count }
}

/** Months that have at least one event starting in them, in calendar order. */
export const getMonthCounts = cache(async (locale: Locale): Promise<MonthCount[]> => {
  const counts = new Array<number>(12).fill(0)
  for (const e of await publishedEvents(locale)) counts[monthIndex(e.startDate)]++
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
 * The homepage banner spot's choices on one site (its Home banners, or its site-wide
 * banners as the Home settings fallback), per spot shape, for the spot and
 * /api/home-banner-rotation/<locale>. Dates are checked here like getLiveBanners.
 */
export async function getHomeSpotBanners(
  locale: Locale,
  today = todayISO(),
): Promise<HomeSpotBanners> {
  const { homeBanners, home } = await db(locale)
  return homeSpotBanners(
    homeBanners.filter((b) => isScheduled(b, today)),
    await getLiveBanners(locale, today),
    home.homeBannerFallback,
  )
}

export const getHomeData = cache(async (locale: Locale): Promise<HomeData> => {
  const events = await publishedEvents(locale)
  const { home } = await db(locale)
  const ids = new Set(events.map((e) => e.id))
  const featured = events
    .filter((e) => e.featured)
    .sort(
      (a, b) =>
        (a.featuredOrder ?? Infinity) - (b.featuredOrder ?? Infinity) ||
        a.startDate.localeCompare(b.startDate),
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
  }
})

/** Cities with guide pages that currently have published events (live `CITY_GUIDES`). */
export const getFeaturedCities = cache(async (locale: Locale): Promise<City[]> => {
  const cityIds = new Set((await publishedEvents(locale)).map((e) => e.city.id))
  return (await db(locale)).home.featuredCities.filter((c) => cityIds.has(c.id))
})

export const getFooterData = cache(async (locale: Locale): Promise<FooterData> => {
  const [guides, segments, events, cities, { home }] = await Promise.all([
    getGuides(locale),
    getSegments(locale),
    publishedEvents(locale),
    getFeaturedCities(locale),
    db(locale),
  ])
  // Home settings order (HTML `FOOT_STATES`), skipping states with no published events.
  const withEvents = new Set(events.map((e) => e.region.id))
  const segmentsWithEvents = new Set(events.map((e) => e.segment.id))
  return {
    // A guide with no events would open an empty list.
    guides: guides.filter((g) => g.showInFooter && g.items.length > 0),
    segments: segments.filter((s) => segmentsWithEvents.has(s.id)),
    states: home.footerStates.filter((r) => withEvents.has(r.id)),
    cities: cities.slice(0, 9),
  }
})

export const getSiteSettings = cache(
  async (locale: Locale): Promise<SiteSettings> => (await db(locale)).site,
)

export const getPageSeo = cache(async (locale: Locale, route: string): Promise<PageSeo | null> => {
  return (await db(locale)).pages.find((p) => p.route === route) ?? null
})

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
