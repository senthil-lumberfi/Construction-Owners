import 'server-only'

/**
 * Loads the public content from Payload (Local API) and maps it to the domain types in
 * ./types. Only src/lib/data.ts and the server actions use this module.
 *
 * Content is small (tens of events), so one cached snapshot per request is loaded with
 * depth 0 and relationships are joined here, which keeps it to a handful of queries.
 */
import config from '@payload-config'
import { cache } from 'react'
import { getPayload } from 'payload'

import type {
  City as CityDoc,
  Event as EventDoc,
  Guide as GuideDoc,
  Media as MediaDoc,
  Region as RegionDoc,
  Segment as SegmentDoc,
} from '@/payload-types'
import type { NormalizedData } from '@/data/normalize'
import { HOME_COPY, PLANNING_GUIDE_COPY } from '@/data/copy'
import { SITE_SETTINGS } from '@/data/site'
import {
  DEFAULT_GALLERY_BATCH,
  DEFAULT_GALLERY_INITIAL,
  DEFAULT_GALLERY_RATIO,
} from '@/lib/gallery-layout'
import { EMPTY_GUIDE_FILTER, resolveGuideItems } from './guides'
import type {
  City,
  Event,
  Guide,
  MediaRef,
  PageSeo,
  Region,
  Segment,
  SeoFields,
  SiteSettings,
  Sponsor,
} from './types'

export const getPayloadClient = cache(() => getPayload({ config }))

type Rel<T extends { id: number }> = number | T | null | undefined
const relId = <T extends { id: number }>(v: Rel<T>): string | null =>
  v == null ? null : String(typeof v === 'object' ? v.id : v)
/** Date-only value from a Payload date (stored as a timestamp). */
const day = (v: string | null | undefined) => (v ? v.slice(0, 10) : null)

/** Each key from `saved` when it has text, else the design's default. */
function withDefaults<T extends Record<string, string>>(
  defaults: T,
  saved: Partial<Record<keyof T, string | null>> | null | undefined,
): T {
  const out = { ...defaults }
  for (const k of Object.keys(defaults) as (keyof T)[]) {
    const v = saved?.[k]?.trim()
    if (v) out[k] = v as T[keyof T]
  }
  return out
}

type MetaDoc = {
  meta?: {
    title?: string | null
    description?: string | null
    image?: Rel<MediaDoc>
    canonicalURL?: string | null
    noindex?: boolean | null
    includeInSitemap?: boolean | null
  }
}

export interface Snapshot extends NormalizedData {
  site: SiteSettings
  pages: PageSeo[]
}

export const loadSnapshot = cache(async (): Promise<Snapshot> => {
  const payload = await getPayloadClient()
  const all = { pagination: false, depth: 0, overrideAccess: false } as const

  const [
    media,
    segDocs,
    regDocs,
    cityDocs,
    eventDocs,
    guideDocs,
    sponsorDocs,
    pageDocs,
    home,
    site,
  ] = await Promise.all([
    payload.find({ collection: 'media', ...all }),
    payload.find({ collection: 'segments', ...all, sort: 'sortOrder' }),
    payload.find({ collection: 'regions', ...all }),
    payload.find({ collection: 'cities', ...all }),
    payload.find({
      collection: 'events',
      ...all,
      draft: false,
      where: { _status: { equals: 'published' } },
    }),
    payload.find({ collection: 'guides', ...all, sort: 'sortOrder' }),
    payload.find({ collection: 'sponsors', ...all, sort: 'createdAt' }),
    payload.find({ collection: 'pages', ...all }),
    payload.findGlobal({ slug: 'home-settings', depth: 0, overrideAccess: false }),
    payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: false }),
  ])

  const mediaById = new Map(media.docs.map((m) => [String(m.id), m]))
  const mediaRef = (v: Rel<MediaDoc>): MediaRef | null => {
    const id = relId(v)
    const m = id ? mediaById.get(id) : undefined
    if (!m?.url) return null
    const sizes = (['thumb', 'card', 'large'] as const)
      .map((k) => m.sizes?.[k])
      .filter((z): z is { url: string; width: number } => Boolean(z?.url && z.width))
      .map((z) => ({ url: z.url, width: z.width }))
    return {
      url: m.url,
      alt: m.alt,
      width: m.width,
      height: m.height,
      focalX: m.focalX,
      focalY: m.focalY,
      sizes,
    }
  }
  const seo = (d: MetaDoc): SeoFields | null =>
    d.meta
      ? {
          title: d.meta.title,
          description: d.meta.description,
          image: mediaRef(d.meta.image),
          canonicalURL: d.meta.canonicalURL,
          noindex: d.meta.noindex,
          includeInSitemap: d.meta.includeInSitemap,
        }
      : null

  const segments: Segment[] = segDocs.docs.map((s: SegmentDoc) => ({
    id: String(s.id),
    label: s.label,
    slug: s.slug,
    description: s.description ?? '',
    color: s.color,
    lightBackground: Boolean(s.lightBackground),
    icon: s.icon,
    sortOrder: s.sortOrder ?? 0,
    seo: seo(s),
  }))
  const regions: Region[] = regDocs.docs.map((r: RegionDoc) => ({
    id: String(r.id),
    code: r.code,
    name: r.name,
    country: r.country,
    slug: r.slug,
    seo: seo(r),
  }))
  const segById = new Map(segments.map((s) => [s.id, s]))
  const regById = new Map(regions.map((r) => [r.id, r]))

  const cities: City[] = []
  for (const c of cityDocs.docs as CityDoc[]) {
    const region = regById.get(relId(c.region) ?? '')
    if (!region) continue
    cities.push({
      id: String(c.id),
      name: c.name,
      slug: c.slug,
      region,
      tip: c.tip || null,
      seo: seo(c),
    })
  }
  const cityById = new Map(cities.map((c) => [c.id, c]))

  const events: Event[] = []
  for (const e of eventDocs.docs as EventDoc[]) {
    const city = cityById.get(relId(e.city) ?? '')
    const region = regById.get(relId(e.region) ?? '')
    const segment = segById.get(relId(e.segment) ?? '')
    if (!city || !region || !segment) continue
    const id = String(e.id)
    const isPartner = e.partnerType === 'partner'
    events.push({
      id,
      name: e.name,
      slug: e.slug,
      startDate: day(e.startDate)!,
      endDate: day(e.endDate)!,
      datesConfirmed: Boolean(e.datesConfirmed),
      status: e.status,
      city,
      region,
      venue: e.venue?.trim() || null,
      segment,
      tradeFocus: e.tradeFocus,
      format: e.format,
      audience: e.audience,
      exhibitFloor: e.exhibitFloor,
      laborModel: e.laborModel,
      organizer: e.organizer,
      expectedAttendance: e.expectedAttendance?.trim() || null,
      websiteUrl: e.websiteUrl?.trim() || null,
      coverageUrl: e.coverageUrl?.trim() || null,
      partnerType: e.partnerType,
      about: e.about,
      image: mediaRef(e.image),
      // The hub only renders for media partners; drop it otherwise.
      hubBlurb: isPartner ? (e.hubBlurb ?? null) : null,
      news: isPartner
        ? (e.news ?? []).map((n, i) => ({
            id: n.id ?? `${id}-news-${i}`,
            date: n.date,
            tag: n.tag,
            title: n.title,
            excerpt: n.excerpt,
            url: n.url || null,
          }))
        : [],
      videos: isPartner
        ? (e.videos ?? []).map((v, i) => ({
            id: v.id ?? `${id}-video-${i}`,
            title: v.title,
            who: v.who,
            duration: v.duration,
            embedUrl: v.embedUrl || null,
            thumbnail: mediaRef(v.thumbnail),
          }))
        : [],
      gallery: isPartner
        ? (e.gallery ?? []).map((g, i) => {
            const image = mediaRef(g.image)
            return {
              id: g.id ?? `${id}-photo-${i}`,
              caption: g.caption,
              image: image ? { ...image, alt: image.alt || g.caption } : null,
              highlight: Boolean(g.highlight),
            }
          })
        : [],
      notifyAttendees: e.notifyAttendees !== false,
      featured: Boolean(e.featured),
      featuredOrder: typeof e.featuredOrder === 'number' ? e.featuredOrder : null,
      guidePdf: mediaRef(e.guidePdf),
      seo: seo(e),
      updatedAt: e.updatedAt,
    })
  }
  // Live site order: start date, then name.
  events.sort((a, b) => a.startDate.localeCompare(b.startDate) || a.name.localeCompare(b.name))
  const eventById = new Map(events.map((e) => [e.id, e]))

  const guides: Guide[] = guideDocs.docs.map((g: GuideDoc) => {
    const pinned = (g.pinned ?? []).flatMap((p) => {
      const event = eventById.get(relId(p.event) ?? '')
      return event ? [{ event, why: p.why?.trim() || null }] : []
    })
    const filter = {
      ...EMPTY_GUIDE_FILTER,
      segments: (g.filter?.segments ?? []).map((s) => relId(s)!),
      countries: g.filter?.countries ?? [],
      regions: (g.filter?.regions ?? []).map((r) => relId(r)!),
      labor: g.filter?.labor ?? 'any',
      formatContains: g.filter?.formatContains?.trim() || null,
      largeExpoOnly: Boolean(g.filter?.largeExpoOnly),
    }
    return {
      id: String(g.id),
      title: g.title,
      slug: g.slug,
      linkLabel: g.linkLabel,
      tag: g.tag,
      intro: g.intro,
      pinned,
      filter,
      items: resolveGuideItems(pinned, filter, events),
      showInFooter: g.showInFooter !== false,
      isHomepageTop10: Boolean(g.isHomepageTop10),
      ranked: Boolean(g.ranked),
      seo: seo(g),
      updatedAt: g.updatedAt,
    }
  })

  const sponsors: Sponsor[] = sponsorDocs.docs.map((s) => ({
    id: String(s.id),
    name: s.name,
    wordmark: s.wordmark,
    headline: s.headline,
    body: s.body,
    ctaLabel: s.ctaLabel,
    url: s.url,
    placements: s.placements,
    active: s.active !== false,
    startDate: day(s.startDate),
    endDate: day(s.endDate),
  }))

  const steps = (site.planningGuide?.beforeYouGo ?? []).map((i) => i.text.trim()).filter(Boolean)

  return {
    segments,
    regions,
    cities,
    events,
    guides,
    sponsors,
    home: {
      heroEvent: eventById.get(relId(home.heroEvent) ?? '') ?? null,
      heroBadge: home.heroBadge ?? '',
      quickLinks: (home.quickLinks ?? []).map((l) => ({ label: l.label, path: l.path })),
      featuredCities: (home.featuredCities ?? []).flatMap((c) => {
        const city = cityById.get(relId(c) ?? '')
        return city ? [city] : []
      }),
      footerStates: (home.footerStates ?? []).flatMap((r) => {
        const region = regById.get(relId(r) ?? '')
        return region ? [region] : []
      }),
      copy: {
        hero: withDefaults(HOME_COPY.hero, home.heroCopy),
        featured: withDefaults(HOME_COPY.featured, home.featuredCopy),
        sections: withDefaults(HOME_COPY.sections, home.sectionCopy),
      },
    },
    // Fresh database before the seed: fall back to the reference settings.
    site: !site.siteName
      ? SITE_SETTINGS
      : {
          siteName: site.siteName,
          titleTemplate: site.titleTemplate,
          defaultTitle: site.defaultTitle,
          defaultDescription: site.defaultDescription,
          organization: site.organization,
          footerHeading: site.footerHeading,
          footerSubheading: site.footerSubheading,
          footerDisclaimer: site.footerDisclaimer,
          planningGuide: {
            kicker: site.planningGuide?.kicker?.trim() || PLANNING_GUIDE_COPY.kicker,
            beforeYouGo: steps.length ? steps : PLANNING_GUIDE_COPY.beforeYouGo,
            partnerNote: site.planningGuide?.partnerNote?.trim() || PLANNING_GUIDE_COPY.partnerNote,
          },
          galleryAspectRatio: site.galleryAspectRatio ?? DEFAULT_GALLERY_RATIO,
          galleryInitialCount: site.galleryInitialCount ?? DEFAULT_GALLERY_INITIAL,
          galleryBatchSize: site.galleryBatchSize ?? DEFAULT_GALLERY_BATCH,
        },
    pages: pageDocs.docs.map((p) => ({ route: p.route, title: p.title, seo: seo(p) })),
  }
})
