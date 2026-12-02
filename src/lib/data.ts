import 'server-only'

/**
 * Data access layer (spec §6). Every page reads through this module and never
 * talks to Payload directly.
 *
 * Phase 1: backed by the reference constants in src/data (normalized in memory).
 * Phase 2: the same signatures switch to Payload's Local API; callers don't change.
 * Only published events are returned (in Phase 1 every seeded event is published).
 */
import { cache } from 'react'

import { MON, MONTHS, MONTH_SLUGS, ROLE_GROUPS } from '@/data/options'
import { normalize } from '@/data/normalize'
import { PAGES, SITE_SETTINGS } from '@/data/site'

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
  Sponsor,
  SponsorPlacement,
  WithCount,
} from './types'

const db = cache(() => normalize())

const publishedEvents = cache(async (): Promise<Event[]> => db().events)

/* ---------------- events ---------------- */

/** Published events sorted by start date, optionally filtered (All events page). */
export const getEvents = cache(async (filters: EventFilters = {}): Promise<Event[]> => {
  return filterEvents(await publishedEvents(), filters)
})

export const getEventBySlug = cache(async (slug: string): Promise<Event | null> => {
  return (await publishedEvents()).find((e) => e.slug === slug) ?? null
})

/** Events starting on or after today's date, soonest first (home "Coming up next"). */
export async function getUpcomingEvents(limit = 6, today = todayISO()): Promise<Event[]> {
  return (await publishedEvents()).filter((e) => e.endDate >= today).slice(0, limit)
}

export const getEventsBySegment = cache(
  async (slug: string): Promise<{ segment: Segment; events: Event[] } | null> => {
    const segment = db().segments.find((s) => s.slug === slug)
    if (!segment) return null
    const events = (await publishedEvents()).filter((e) => e.segment.id === segment.id)
    return { segment, events }
  },
)

/** State/province page. Null when the region is unknown or has no published events. */
export const getEventsByRegion = cache(
  async (slug: string): Promise<{ region: Region; events: Event[]; cities: City[] } | null> => {
    const region = db().regions.find((r) => r.slug === slug)
    if (!region) return null
    const events = (await publishedEvents()).filter((e) => e.region.id === region.id)
    if (!events.length) return null
    const cities = [...new Map(events.map((e) => [e.city.id, e.city])).values()]
    return { region, events, cities }
  },
)

/** City page. Null when the city is unknown or has no published events. */
export const getEventsByCity = cache(
  async (slug: string): Promise<{ city: City; events: Event[] } | null> => {
    const city = db().cities.find((c) => c.slug === slug)
    if (!city) return null
    const events = (await publishedEvents()).filter((e) => e.city.id === city.id)
    if (!events.length) return null
    return { city, events }
  },
)

/** Month page; accepts "january" or a 0-based index. Null for an invalid month. */
export const getEventsByMonth = cache(
  async (month: string | number): Promise<{ month: MonthCount; events: Event[] } | null> => {
    const index = resolveMonth(month)
    if (index === null) return null
    const events = (await publishedEvents()).filter((e) => monthIndex(e.startDate) === index)
    return { month: monthInfo(index, events.length), events }
  },
)

/** Same segment, excluding the event itself (reference: up to 6). */
export async function getRelatedEvents(event: Event, limit = 6): Promise<Event[]> {
  return (await publishedEvents())
    .filter((e) => e.segment.id === event.segment.id && e.id !== event.id)
    .slice(0, limit)
}

/** Calendar rows: one per segment in sort order, each with its events by date. */
export const getCalendarEvents = cache(async (): Promise<CalendarRow[]> => {
  const events = await publishedEvents()
  return (await getSegments()).map((segment) => ({
    segment,
    events: events.filter((e) => e.segment.id === segment.id),
  }))
})

/* ---------------- guides ---------------- */

/** Guides with their numbered lists resolved against published events. */
export const getGuides = cache(async (): Promise<Guide[]> => {
  const events = await publishedEvents()
  return db().guides.map((g) => ({ ...g, items: resolveGuideItems(g.pinned, g.filter, events) }))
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
  return [...db().segments].sort((a, b) => a.sortOrder - b.sortOrder)
})

/** All segments in sort order with their published event counts (zero included). */
export const getSegmentsWithCounts = cache(async (): Promise<WithCount<Segment>[]> => {
  const events = await publishedEvents()
  return (await getSegments()).map((item) => ({
    item,
    count: events.filter((e) => e.segment.id === item.id).length,
  }))
})

/** Regions that have published events, most events first, then by name. */
export const getRegionsWithCounts = cache(async (): Promise<WithCount<Region>[]> => {
  const counts = new Map<ID, WithCount<Region>>()
  for (const e of await publishedEvents()) {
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
  for (const e of await publishedEvents()) cities.set(e.city.id, e.city)
  return [...cities.values()].sort((a, b) => a.name.localeCompare(b.name))
})

function monthInfo(index: number, count: number): MonthCount {
  return { index, name: MONTHS[index], short: MON[index], slug: MONTH_SLUGS[index], count }
}

/** Months that have at least one event starting in them, in calendar order. */
export const getMonthCounts = cache(async (): Promise<MonthCount[]> => {
  const counts = new Array<number>(12).fill(0)
  for (const e of await publishedEvents()) counts[monthIndex(e.startDate)]++
  return counts.map((n, i) => monthInfo(i, n)).filter((m) => m.count > 0)
})

/* ---------------- home, footer, sponsors, settings ---------------- */

/** First active sponsor for a placement whose date window includes today. */
export const getSponsor = cache(
  async (placement: SponsorPlacement, today = todayISO()): Promise<Sponsor | null> => {
    return (
      db().sponsors.find(
        (s) =>
          s.active &&
          s.placements.includes(placement) &&
          (!s.startDate || s.startDate <= today) &&
          (!s.endDate || s.endDate >= today),
      ) ?? null
    )
  },
)

export const getHomeData = cache(async (): Promise<HomeData> => {
  const events = await publishedEvents()
  const { home } = db()
  const ids = new Set(events.map((e) => e.id))
  const heroEvent = home.heroEvent && ids.has(home.heroEvent.id) ? home.heroEvent : null
  const guides = await getGuides()

  const [segments, regions, months, upcoming, sponsor] = await Promise.all([
    getSegmentsWithCounts(),
    getRegionsWithCounts(),
    getMonthCounts(),
    getUpcomingEvents(6),
    getSponsor('home'),
  ])

  return {
    eventCount: events.length,
    hero: heroEvent ? { event: heroEvent, badge: home.heroBadge } : null,
    quickLinks: home.quickLinks,
    partnerEvents: events.filter((e) => e.partnerType === 'partner'),
    top10: guides.find((g) => g.isHomepageTop10) ?? null,
    segments,
    upcoming,
    regions,
    months,
    sponsor,
  }
})

/** Cities with guide pages that currently have published events (live `CITY_GUIDES`). */
export const getFeaturedCities = cache(async (): Promise<City[]> => {
  const cityIds = new Set((await publishedEvents()).map((e) => e.city.id))
  return db().home.featuredCities.filter((c) => cityIds.has(c.id))
})

export const getFooterData = cache(async (): Promise<FooterData> => {
  const [guides, segments, events, cities] = await Promise.all([
    getGuides(),
    getSegments(),
    publishedEvents(),
    getFeaturedCities(),
  ])
  // Live footer: most events first; ties keep the order the region first appears in
  // the date-sorted list (the home grid breaks ties by name instead).
  const counts = new Map<ID, WithCount<Region>>()
  for (const e of events) {
    const c = counts.get(e.region.id)
    if (c) c.count++
    else counts.set(e.region.id, { item: e.region, count: 1 })
  }
  const regions = [...counts.values()].sort((a, b) => b.count - a.count)
  return {
    guides: guides.filter((g) => g.showInFooter),
    segments,
    // Live footer: the 9 states/provinces with the most events, automatically.
    states: regions.slice(0, 9).map((r) => r.item),
    cities: cities.slice(0, 9),
  }
})

export const getSiteSettings = cache(async (): Promise<SiteSettings> => SITE_SETTINGS)

export const getPageSeo = cache(async (route: string): Promise<PageSeo | null> => {
  return PAGES.find((p) => p.route === route) ?? null
})

/* ---------------- attendance ---------------- */

/**
 * "Who's going": total plus counts by role group; never names.
 * Phase 1 has no database, so server counts are zero and the browser adds the
 * visitor's own localStorage pick on top. Phase 2 counts RSVPs in Postgres.
 */
export async function getGoingSummary(eventId: ID): Promise<GoingSummary> {
  void eventId
  const byGroup = Object.fromEntries(ROLE_GROUPS.map((g) => [g.key, 0])) as GoingSummary['byGroup']
  return { total: 0, byGroup }
}

/** Event ids the visitor said they're going to. Phase 1: localStorage only, so empty here. */
export async function getVisitorRsvpEventIds(visitorId: string | null): Promise<ID[]> {
  void visitorId
  return []
}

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
