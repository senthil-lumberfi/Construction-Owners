import 'server-only'

/**
 * Data access layer (spec §6). Every page reads through this module and never
 * talks to Payload directly.
 *
 * Backed by Payload's Local API (src/lib/cms.ts loads one snapshot per request).
 * Only published events are returned; guides, counts and pages only see those.
 */
import { cache } from 'react'

import { MON, MONTHS, MONTH_SLUGS } from '@/data/options'

import { getEventGoingSummary } from './attendance'
import { homepageSpot, isScheduled } from './banners'
import { loadSnapshot } from './cms'

import { compareByDate, isDated, monthIndex, todayISO } from './dates'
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
  HomepageSpot,
  WithCount,
} from './types'

const db = loadSnapshot

const publishedEvents = cache(async (): Promise<Event[]> => (await db()).events)

/* ---------------- events ---------------- */

/** Published events sorted by start date, optionally filtered (All events page). */
export const getEvents = cache(async (filters: EventFilters = {}): Promise<Event[]> => {
  return filterEvents(await publishedEvents(), filters)
})

export const getEventBySlug = cache(async (slug: string): Promise<Event | null> => {
  return (await publishedEvents()).find((e) => e.slug === slug) ?? null
})

/** Events not yet over, soonest first (home "Coming up next"); undated ones are left out. */
export async function getUpcomingEvents(limit = 6, today = todayISO()): Promise<Event[]> {
  return (await publishedEvents()).filter((e) => isDated(e) && e.endDate >= today).slice(0, limit)
}

export const getEventsBySegment = cache(
  async (slug: string): Promise<{ segment: Segment; events: Event[] } | null> => {
    const segment = (await db()).segments.find((s) => s.slug === slug)
    if (!segment) return null
    // Listed on the page of every segment it has, not just the main one.
    const events = (await publishedEvents()).filter((e) =>
      e.segments.some((s) => s.id === segment.id),
    )
    return { segment, events }
  },
)

/** State/province page. Null when the region is unknown or has no published events. */
export const getEventsByRegion = cache(
  async (slug: string): Promise<{ region: Region; events: Event[]; cities: City[] } | null> => {
    const region = (await db()).regions.find((r) => r.slug === slug)
    if (!region) return null
    const events = (await publishedEvents()).filter((e) => e.region?.id === region.id)
    if (!events.length) return null
    const cities = [
      ...new Map(events.flatMap((e) => (e.city ? [[e.city.id, e.city] as const] : []))).values(),
    ]
    return { region, events, cities }
  },
)

/** City page. Null when the city is unknown or has no published events. */
export const getEventsByCity = cache(
  async (slug: string): Promise<{ city: City; events: Event[] } | null> => {
    const city = (await db()).cities.find((c) => c.slug === slug)
    if (!city) return null
    const events = (await publishedEvents()).filter((e) => e.city?.id === city.id)
    if (!events.length) return null
    return { city, events }
  },
)

/** Month page; accepts "january" or a 0-based index. Null for an invalid month. */
export const getEventsByMonth = cache(
  async (month: string | number): Promise<{ month: MonthCount; events: Event[] } | null> => {
    const index = resolveMonth(month)
    if (index === null) return null
    // Undated events stay off month pages until they have dates.
    const events = (await publishedEvents()).filter(
      (e) => isDated(e) && monthIndex(e.startDate) === index,
    )
    return { month: monthInfo(index, events.length), events }
  },
)

/** Same segment, excluding the event itself (reference: up to 6). */
export async function getRelatedEvents(event: Event, limit = 6): Promise<Event[]> {
  return (await publishedEvents())
    .filter((e) => e.segment.id === event.segment.id && e.id !== event.id)
    .slice(0, limit)
}

/**
 * Calendar rows: one per main segment with published events, in sort order, events by
 * date. Events with dates to be announced aren't on the calendar.
 */
export const getCalendarEvents = cache(async (): Promise<CalendarRow[]> => {
  const events = (await publishedEvents()).filter(isDated)
  return (await getSegments())
    .map((segment) => ({
      segment,
      events: events.filter((e) => e.segment.id === segment.id),
    }))
    .filter((row) => row.events.length > 0)
})

/* ---------------- guides ---------------- */

/** Guides with their numbered lists resolved against published events. */
export const getGuides = cache(async (): Promise<Guide[]> => {
  const events = await publishedEvents()
  return (await db()).guides.map((g) => ({
    ...g,
    items: resolveGuideItems(g.pinned, g.filter, events),
  }))
})

export const getGuide = cache(async (slug: string): Promise<Guide | null> => {
  return (await getGuides()).find((g) => g.slug === slug) ?? null
})

/** Guides that include the event ("Featured in" chips). */
export const getGuidesForEvent = cache(async (eventId: ID): Promise<Guide[]> => {
  return (await getGuides()).filter((g) => g.items.some((it) => it.event.id === eventId))
})

/* ---------------- taxonomy ---------------- */

export const getSegments = cache(async (): Promise<Segment[]> => {
  return [...(await db()).segments].sort((a, b) => a.sortOrder - b.sortOrder)
})

/** All segments in sort order with their published event counts (any of an event's segments). */
export const getSegmentsWithCounts = cache(async (): Promise<WithCount<Segment>[]> => {
  const events = await publishedEvents()
  return (await getSegments()).map((item) => ({
    item,
    count: events.filter((e) => e.segments.some((s) => s.id === item.id)).length,
  }))
})

/** Regions that have published events, most events first, then by name. */
export const getRegionsWithCounts = cache(async (): Promise<WithCount<Region>[]> => {
  const counts = new Map<ID, WithCount<Region>>()
  for (const e of await publishedEvents()) {
    if (!e.region) continue
    const c = counts.get(e.region.id)
    if (c) c.count++
    else counts.set(e.region.id, { item: e.region, count: 1 })
  }
  return [...counts.values()].sort(
    (a, b) => b.count - a.count || a.item.name.localeCompare(b.item.name),
  )
})

/** Cities that have published events, by name. */
export const getCitiesWithEvents = cache(async (): Promise<City[]> => {
  const cities = new Map<ID, City>()
  for (const e of await publishedEvents()) if (e.city) cities.set(e.city.id, e.city)
  return [...cities.values()].sort((a, b) => a.name.localeCompare(b.name))
})

function monthInfo(index: number, count: number): MonthCount {
  return { index, name: MONTHS[index], short: MON[index], slug: MONTH_SLUGS[index], count }
}

/** Months that have at least one event starting in them, in calendar order. */
export const getMonthCounts = cache(async (): Promise<MonthCount[]> => {
  const counts = new Array<number>(12).fill(0)
  for (const e of await publishedEvents()) if (isDated(e)) counts[monthIndex(e.startDate)]++
  return counts.map((n, i) => monthInfo(i, n)).filter((m) => m.count > 0)
})

/* ---------------- home, footer, sponsors, settings ---------------- */

/**
 * Banners live today (active and inside their dates), for the banner spots and
 * /api/banner-rotation. Dates are checked here, at render time (pages and the endpoint
 * refresh at least hourly), so scheduled banners start and stop without a save.
 */
export async function getLiveBanners(today = todayISO()): Promise<Banner[]> {
  return (await db()).banners.filter((b) => isScheduled(b, today))
}

/** What the homepage banner spot shows today (Home settings → Homepage banner). */
export async function getHomepageSpot(today = todayISO()): Promise<HomepageSpot> {
  return homepageSpot((await db()).home.homepageBanner, today)
}

export const getHomeData = cache(async (): Promise<HomeData> => {
  const events = await publishedEvents()
  const { home } = await db()
  const ids = new Set(events.map((e) => e.id))
  const heroEvent = home.heroEvent && ids.has(home.heroEvent.id) ? home.heroEvent : null
  const guides = await getGuides()

  const [segments, regions, months, upcoming] = await Promise.all([
    getSegmentsWithCounts(),
    getRegionsWithCounts(),
    getMonthCounts(),
    getUpcomingEvents(6),
  ])

  return {
    eventCount: events.length,
    hero: heroEvent ? { event: heroEvent, badge: home.heroBadge } : null,
    quickLinks: home.quickLinks,
    featured: events
      .filter((e) => e.featured)
      .sort(
        (a, b) =>
          (a.featuredOrder ?? Infinity) - (b.featuredOrder ?? Infinity) || compareByDate(a, b),
      ),
    copy: home.copy,
    top10: guides.find((g) => g.isHomepageTop10) ?? null,
    segments,
    upcoming,
    regions,
    months,
  }
})

/** Cities with guide pages that currently have published events (live `CITY_GUIDES`). */
export const getFeaturedCities = cache(async (): Promise<City[]> => {
  const cityIds = new Set((await publishedEvents()).flatMap((e) => e.city?.id ?? []))
  return (await db()).home.featuredCities.filter((c) => cityIds.has(c.id))
})

export const getFooterData = cache(async (): Promise<FooterData> => {
  const [guides, segments, events, cities, { home }] = await Promise.all([
    getGuides(),
    getSegments(),
    publishedEvents(),
    getFeaturedCities(),
    db(),
  ])
  // Home settings order (HTML `FOOT_STATES`), skipping states with no published events.
  const withEvents = new Set(events.flatMap((e) => e.region?.id ?? []))
  const segmentsWithEvents = new Set(events.flatMap((e) => e.segments.map((s) => s.id)))
  return {
    // A guide with no events would open an empty list.
    guides: guides.filter((g) => g.showInFooter && g.items.length > 0),
    segments: segments.filter((s) => segmentsWithEvents.has(s.id)),
    states: home.footerStates.filter((r) => withEvents.has(r.id)),
    cities: cities.slice(0, 9),
  }
})

export const getSiteSettings = cache(async (): Promise<SiteSettings> => (await db()).site)

export const getPageSeo = cache(async (route: string): Promise<PageSeo | null> => {
  return (await db()).pages.find((p) => p.route === route) ?? null
})

/* ---------------- attendance ---------------- */

/** "Who's going": total plus counts by role from the RSVPs; never names. */
export async function getGoingSummary(eventId: ID): Promise<GoingSummary> {
  return getEventGoingSummary(eventId)
}

/** Event ids the visitor said they're going to. */
/* ---------------- static params (generateStaticParams) ---------------- */

export async function getEventSlugs(): Promise<string[]> {
  return (await publishedEvents()).map((e) => e.slug)
}

export async function getSegmentSlugs(): Promise<string[]> {
  return (await getSegments()).map((s) => s.slug)
}

export async function getRegionSlugs(): Promise<string[]> {
  return (await getRegionsWithCounts()).map((r) => r.item.slug)
}

export async function getCitySlugs(): Promise<string[]> {
  return (await getCitiesWithEvents()).map((c) => c.slug)
}

export async function getGuideSlugs(): Promise<string[]> {
  return (await getGuides()).map((g) => g.slug)
}

export async function getMonthSlugs(): Promise<string[]> {
  return MONTH_SLUGS
}
