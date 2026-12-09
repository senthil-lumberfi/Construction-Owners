/**
 * Maps the reference constants to Payload-shaped records (spec §5 mapping table).
 * Phase 1: src/lib/data.ts reads these in memory.
 * Phase 2: the seed script reuses this mapping to upsert into Postgres.
 */
import type {
  City,
  Event,
  GalleryItem,
  Guide,
  GuideFilter,
  HomeSettings,
  NewsItem,
  Region,
  Segment,
  VideoItem,
} from '@/lib/types'
import { compareByDate } from '@/lib/dates'
import { slugify } from '@/lib/format'
import { resolveGuideItems } from '@/lib/guides'
import { EVENT_SECTIONS, HOME_SECTIONS, allShown } from '@/lib/sections'

import { EVENTS } from './events'
import { FEATURED } from './featured'
import { GUIDES, HOMEPAGE_TOP10_GUIDE } from './guides'
import { CITY_TIPS, FEATURED_EVENTS, FOOTER_STATE_CODES, HOME_COPY, RANKED_GUIDES } from './copy'
import { CITY_GUIDES, HERO_BADGE, HERO_EVENT, QUICK_LINKS } from './home'
import { REGIONS } from './regions'
import { SEGMENTS } from './segments'
import type { ReferenceEvent, ReferenceFeatured } from './types'

/** Stable timestamp for seed data (used for sitemap lastModified in Phase 1). */
const SEED_UPDATED_AT = '2026-12-02T00:00:00.000Z'

const regionKey = (country: string, code: string) => `${country}-${code}`

function buildSegments(): Segment[] {
  return SEGMENTS.map((s, i) => ({
    id: s.key,
    label: s.label,
    slug: slugify(s.label),
    description: s.desc,
    color: s.color,
    lightBackground: Boolean(s.light),
    showOnHomepage: true,
    icon: s.key,
    sortOrder: i,
    available: true,
    seo: null,
  }))
}

function buildRegions(): Region[] {
  return REGIONS.map((r) => ({
    id: regionKey(r.country, r.code),
    code: r.code,
    name: r.name,
    country: r.country,
    slug: slugify(r.name),
    available: true,
    seo: null,
  }))
}

function buildCities(regionsByKey: Map<string, Region>): City[] {
  const seen = new Map<string, City>()
  for (const e of EVENTS) {
    const slug = slugify(e.city)
    if (seen.has(slug)) continue
    const region = regionsByKey.get(regionKey(e.ctry, e.reg))
    if (!region) throw new Error(`Unknown region ${e.ctry}-${e.reg} for ${e.id}`)
    seen.set(slug, {
      id: slug,
      name: e.city,
      slug,
      region,
      tip: CITY_TIPS[e.city] ?? null,
      available: true,
      seo: null,
    })
  }
  return [...seen.values()]
}

function mapHub(eventId: string, f: ReferenceFeatured | undefined) {
  if (!f) return { hubBlurb: null, news: [], videos: [], gallery: [] }
  const news: NewsItem[] = f.news.map((n, i) => ({
    id: `${eventId}-news-${i}`,
    date: n.d,
    tag: n.tag,
    title: n.t,
    excerpt: n.x,
    url: n.url || null,
  }))
  const videos: VideoItem[] = f.floor.map((v, i) => ({
    id: `${eventId}-video-${i}`,
    title: v.t,
    who: v.who,
    duration: v.dur,
    embedUrl: v.embed || null,
    thumbnail: v.thumb ? { url: v.thumb, alt: '' } : null,
  }))
  const gallery: GalleryItem[] = f.gallery.map((g, i) => ({
    id: `${eventId}-photo-${i}`,
    caption: g.cap,
    image: g.src ? { url: g.src, alt: g.cap } : null,
    // The reference's wide tiles become highlights (large tiles).
    highlight: g.size === 'w',
  }))
  return { hubBlurb: f.blurb, news, videos, gallery }
}

function mapEvent(
  e: ReferenceEvent,
  segmentsByKey: Map<string, Segment>,
  regionsByKey: Map<string, Region>,
  citiesBySlug: Map<string, City>,
): Event {
  const segment = segmentsByKey.get(e.g)
  const region = regionsByKey.get(regionKey(e.ctry, e.reg))
  const city = citiesBySlug.get(slugify(e.city))
  if (!segment || !region || !city) throw new Error(`Bad references on event ${e.id}`)

  // `url` → websiteUrl, except a constructionowners.com URL on a coverage event → coverageUrl.
  const isCoverageUrl = e.co === 'coverage' && /constructionowners\.com/i.test(e.url)

  return {
    id: e.id,
    name: e.n,
    slug: e.id,
    startDate: e.s,
    endDate: e.e,
    timingNote: null,
    datesConfirmed: e.st === 'c',
    status: 'scheduled',
    city,
    region,
    // Leave empty when it is just "City, ST".
    venue: e.venue && e.venue !== `${e.city}, ${e.reg}` ? e.venue : null,
    segment,
    segments: [segment],
    tradeFocus: e.seg,
    format: e.fmt,
    audience: e.aud,
    exhibitFloor: e.expo,
    laborModel: e.labor,
    organizer: e.org,
    expectedAttendance: e.att ?? null,
    websiteUrl: e.url && !isCoverageUrl ? e.url : null,
    coverageUrl: isCoverageUrl ? e.url : null,
    partnerType: e.co ?? 'none',
    about: e.about,
    image: null,
    ...mapHub(e.id, e.co === 'partner' ? FEATURED[e.id] : undefined),
    notifyAttendees: true,
    featured: FEATURED_EVENTS.includes(e.id),
    featuredOrder: null,
    guidePdf: null,
    seo: null,
    showOn: allShown(EVENT_SECTIONS),
    updatedAt: SEED_UPDATED_AT,
  }
}

export interface NormalizedData {
  segments: Segment[]
  regions: Region[]
  cities: City[]
  /** Sorted by start date, then name (live order). */
  events: Event[]
  guides: Guide[]
  home: HomeSettings
}

export function normalize(): NormalizedData {
  const segments = buildSegments()
  const regions = buildRegions()
  const segmentsByKey = new Map(segments.map((s) => [s.id, s]))
  const regionsByKey = new Map(regions.map((r) => [r.id, r]))
  const cities = buildCities(regionsByKey)
  const citiesBySlug = new Map(cities.map((c) => [c.slug, c]))

  // Live site order: start date, then name.
  const events = EVENTS.map((e) => mapEvent(e, segmentsByKey, regionsByKey, citiesBySlug)).sort(
    compareByDate,
  )
  const eventsById = new Map(events.map((e) => [e.id, e]))

  const eventRef = (guide: string, id: string): Event => {
    const ev = eventsById.get(id)
    if (!ev) throw new Error(`Guide ${guide} references unknown event ${id}`)
    return ev
  }
  const guides: Guide[] = GUIDES.map((g) => {
    const f = g.filter ?? {}
    const pinned = (g.pinned ?? []).map((p) => ({
      event: eventRef(g.key, p.id),
      why: p.why ?? null,
    }))
    const filter: GuideFilter = {
      segments: f.segments ?? [],
      countries: f.countries ?? [],
      regions: f.regions ?? [],
      labor: f.labor ?? 'any',
      formatContains: f.formatContains ?? null,
      largeExpoOnly: f.largeExpoOnly ?? false,
    }
    return {
      id: g.key,
      title: g.title,
      slug: g.key,
      linkLabel: g.link,
      tag: g.tag,
      intro: g.intro,
      pinned,
      filter,
      items: resolveGuideItems(pinned, filter, events),
      showInFooter: true,
      isHomepageTop10: g.key === HOMEPAGE_TOP10_GUIDE,
      ranked: RANKED_GUIDES.includes(g.key),
      seo: null,
      updatedAt: SEED_UPDATED_AT,
    }
  })

  const home: HomeSettings = {
    heroEvent: eventsById.get(HERO_EVENT) ?? null,
    heroBadge: HERO_BADGE,
    quickLinks: QUICK_LINKS,
    featuredCities: CITY_GUIDES.map((c) => citiesBySlug.get(slugify(c))).filter(
      (c): c is City => !!c,
    ),
    footerStates: FOOTER_STATE_CODES.map((code) => regions.find((r) => r.code === code)).filter(
      (r): r is Region => !!r,
    ),
    copy: HOME_COPY,
    showOn: allShown(HOME_SECTIONS),
    // The seed fills the custom banner with the Lumber ad (src/data/sponsors.ts).
    homepageBanner: { mode: 'custom', banner: null, fallbackOutsideDates: false },
  }

  return { segments, regions, cities, events, guides, home }
}
