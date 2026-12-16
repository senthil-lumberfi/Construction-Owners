import 'server-only'

/**
 * Loads the public content from Payload (Local API) and maps it to the domain types in
 * ./types. Only src/lib/data.ts and the server actions use this module.
 *
 * Content is small (tens of events), so one cached snapshot per request and locale is
 * loaded with depth 0 and relationships are joined here, which keeps it to a handful
 * of queries.
 *
 * Locales: text comes back in the requested locale (empty Canada fields fall back to
 * the US text). Events, guides, banners and pages not available in the locale's
 * country are left out. Segments, states/provinces and cities stay in, flagged
 * `available`, so an event still shows its segment and place; only available ones
 * get links and pages.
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
  Navigation,
  Segment as SegmentDoc,
  SitePage as SitePageDoc,
} from '@/payload-types'
import type { NormalizedData } from '@/data/normalize'
import { HOME_COPY } from '@/data/copy'
import { SITE_SETTINGS } from '@/data/site'
import {
  DEFAULT_GALLERY_BATCH,
  DEFAULT_GALLERY_INITIAL,
  DEFAULT_GALLERY_RATIO,
} from '@/lib/gallery-layout'
import { isAvailableIn, showsOn } from './availability'
import { clampWeight } from './banners'
import { compareByDate } from './dates'
import { EMPTY_GUIDE_FILTER, resolveGuideItems } from './guides'
import { hasContent, hasRichText, text } from './hasContent'
import { DEFAULT_LOCALE, countryOf, type Country, type Locale } from './locales'
import { EVENT_SECTIONS, HOME_SECTIONS, SITE_SECTIONS } from './sections'
import type {
  Banner,
  BannerImage,
  HomepageBanner,
  City,
  Event,
  Guide,
  MediaRef,
  PageSeo,
  Region,
  Segment,
  SeoFields,
  NavSettings,
  SitePage,
  SiteSettings,
} from './types'
import {
  AUTO_COLUMNS,
  COLUMN_SORTS,
  DEFAULT_AUTO_COLUMN,
  toNavLinks,
  type AutoColumnKey,
  type AutoColumnSettings,
} from './nav'
import { eventGuide } from './event-guide'
import { hubSpotForms } from './hubspot'
import { runEventBlock } from './run-event'
import { socialUrls } from './social'
import { parseVideoUrl } from './video'

export const getPayloadClient = cache(() => getPayload({ config }))

type Rel<T extends { id: number }> = number | T | null | undefined
const relId = <T extends { id: number }>(v: Rel<T>): string | null =>
  v == null ? null : String(typeof v === 'object' ? v.id : v)
/** Date-only value from a Payload date (stored as a timestamp). */
const day = (v: string | null | undefined) => (v ? v.slice(0, 10) : null)

/** Text or '' for required strings (blank and "TBA"-style placeholders become ''). */
const str = (v: string | null | undefined) => text(v) ?? ''

/**
 * Wording groups. Headings (`keepDefault`) fall back to the design's wording when
 * left empty. Every other key (kickers, intros, subtitles) is hidden on the site
 * when the editor clears it; the design's wording is used only before the group
 * has ever been saved (a fresh database).
 */
function withDefaults<T extends Record<string, string>>(
  defaults: T,
  saved: Partial<Record<keyof T, string | null>> | null | undefined,
  keepDefault: (keyof T)[] = [],
): T {
  const out = { ...defaults }
  if (!saved || !Object.keys(defaults).some((k) => saved[k] != null)) return out
  for (const k of Object.keys(defaults) as (keyof T)[]) {
    const v = text(saved[k])
    out[k] = (v ?? (keepDefault.includes(k) ? defaults[k] : '')) as T[keyof T]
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

/** "Show on" switches for `country`: { banner: true, related: false, … }. */
function showOnFor<K extends string>(
  keys: readonly K[],
  saved: unknown,
  country: Country,
): Record<K, boolean> {
  const groups = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>
  return Object.fromEntries(keys.map((k) => [k, showsOn(groups[k], country)])) as Record<K, boolean>
}

export interface Snapshot extends NormalizedData {
  locale: Locale
  site: SiteSettings
  pages: PageSeo[]
  /** Published content pages (Content → Pages) on this site. */
  sitePages: SitePage[]
  /** Active banners that have something to show (dates are checked when used). */
  banners: Banner[]
  /** Header and footer links ("Navigation & footer"). */
  nav: NavSettings
}

type NavDoc = Navigation
type ColumnDoc = NonNullable<NonNullable<NavDoc['autoColumns']>[AutoColumnKey]>

/** One automatic footer column's settings; ids of items as strings. */
function autoColumnSettings(c: ColumnDoc | null | undefined): AutoColumnSettings {
  const ids = (list: unknown) =>
    (Array.isArray(list) ? list : []).flatMap((v) => relId(v as Rel<{ id: number }>) ?? [])
  const sort = COLUMN_SORTS.find((s) => s.value === c?.sort)?.value
  const max = typeof c?.maxItems === 'number' && c.maxItems > 0 ? Math.floor(c.maxItems) : null
  return {
    show: c?.show !== false,
    heading: text(c?.heading),
    maxItems: max,
    sort: sort ?? DEFAULT_AUTO_COLUMN.sort,
    hide: ids(c?.hide),
    pin: ids(c?.pin),
  }
}

/** The "Navigation & footer" global for one site (already in that site's locale). */
function navSettings(doc: NavDoc, locale: Locale): NavSettings {
  return {
    headerLinks: toNavLinks(doc.headerLinks, locale),
    footerColumns: (doc.footerColumns ?? []).flatMap((col) => {
      const heading = text(col.heading)
      const links = toNavLinks(col.links, locale)
      // A column needs a heading and at least one link.
      return heading && links.length ? [{ heading, links }] : []
    }),
    bottomLinks: toNavLinks(doc.bottomLinks, locale),
    social: socialUrls(doc.social),
    copyright: str(doc.copyright),
    footerHeading: str(doc.footerHeading),
    footerSubheading: str(doc.footerSubheading),
    footerDisclaimer: str(doc.footerDisclaimer),
    formPrivacyNote: str(doc.formPrivacyNote),
    autoColumns: Object.fromEntries(
      AUTO_COLUMNS.map((k) => [k, autoColumnSettings(doc.autoColumns?.[k])]),
    ) as Record<AutoColumnKey, AutoColumnSettings>,
  }
}

export const loadSnapshot = cache(async (locale: Locale): Promise<Snapshot> => {
  const payload = await getPayloadClient()
  const all = { pagination: false, depth: 0, overrideAccess: false, locale } as const
  const country = countryOf(locale)
  const availableHere = (d: { availableIn?: unknown }) => isAvailableIn(d.availableIn, country)

  const [
    media,
    segDocs,
    typeDocs,
    regDocs,
    cityDocs,
    eventDocs,
    guideDocs,
    bannerDocs,
    pageDocs,
    sitePageDocs,
    home,
    site,
    navDoc,
    sponsorDocs,
  ] = await Promise.all([
    payload.find({ collection: 'media', ...all }),
    payload.find({ collection: 'segments', ...all, sort: 'sortOrder' }),
    payload.find({ collection: 'event-types', ...all }),
    payload.find({ collection: 'regions', ...all }),
    payload.find({ collection: 'cities', ...all }),
    payload.find({
      collection: 'events',
      ...all,
      draft: false,
      where: { _status: { equals: 'published' } },
    }),
    payload.find({ collection: 'guides', ...all, sort: 'sortOrder' }),
    payload.find({ collection: 'banners', ...all, where: { active: { equals: true } } }),
    payload.find({ collection: 'pages', ...all }),
    payload.find({
      collection: 'site-pages',
      ...all,
      draft: false,
      where: { _status: { equals: 'published' } },
    }),
    payload.findGlobal({ slug: 'home-settings', depth: 0, overrideAccess: false, locale }),
    payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: false, locale }),
    payload.findGlobal({ slug: 'navigation', depth: 0, overrideAccess: false, locale }),
    // Only for alt text: an image banner without alt text uses its sponsor's name.
    // No `select`: Payload skips the US fallback for selected fields (Canada names).
    payload.find({ collection: 'sponsors', ...all }),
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
      alt: m.alt ?? '',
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
    label: s.label ?? '',
    slug: s.slug ?? '',
    description: str(s.description),
    color: s.color,
    lightBackground: Boolean(s.lightBackground),
    showOnHomepage: Boolean(s.showOnHomepage),
    icon: s.icon,
    sortOrder: s.sortOrder ?? 0,
    available: availableHere(s),
    seo: seo(s),
  }))
  const regions: Region[] = regDocs.docs.map((r: RegionDoc) => ({
    id: String(r.id),
    code: r.code,
    name: r.name ?? '',
    country: r.country,
    slug: r.slug ?? '',
    available: availableHere(r),
    seo: seo(r),
  }))
  const segById = new Map(segments.map((s) => [s.id, s]))
  const typeById = new Map(typeDocs.docs.map((t) => [String(t.id), t.name]))
  const regById = new Map(regions.map((r) => [r.id, r]))

  const cities: City[] = []
  for (const c of cityDocs.docs as CityDoc[]) {
    const region = regById.get(relId(c.region) ?? '')
    if (!region) continue
    cities.push({
      id: String(c.id),
      name: c.name ?? '',
      slug: c.slug ?? '',
      region,
      tip: text(c.tip),
      available: availableHere(c),
      seo: seo(c),
    })
  }
  const cityById = new Map(cities.map((c) => [c.id, c]))

  // Events with dates to be announced are left out of both sites unless Site settings
  // shows them; they appear by themselves once an editor adds dates.
  const showUndated = Boolean(site?.showUndatedEvents)
  const events: Event[] = []
  for (const e of eventDocs.docs as EventDoc[]) {
    if (!availableHere(e)) continue
    // City and state can be "to be announced"; the city's state wins when both are set.
    const city = cityById.get(relId(e.city) ?? '') ?? null
    const region = city?.region ?? regById.get(relId(e.region) ?? '') ?? null
    const eventSegments = (e.segments ?? []).flatMap((s) => segById.get(relId(s) ?? '') ?? [])
    const segment = eventSegments[0]
    if (!segment) continue
    const id = String(e.id)
    const startDate = day(e.startDate)
    const endDate = day(e.endDate)
    // Dates come as a pair; half a pair counts as "to be announced".
    const dated = Boolean(startDate && endDate)
    if (!dated && !showUndated) continue
    const isPartner = e.partnerType === 'partner'
    events.push({
      id,
      name: e.name ?? '',
      slug: e.slug ?? '',
      startDate: dated ? startDate : null,
      endDate: dated ? endDate : null,
      timingNote: dated ? null : text(e.timingNote),
      datesConfirmed: Boolean(e.datesConfirmed),
      status: e.status,
      city,
      region,
      // Empty optional values become null (or '') here, so pages can hide them.
      venue: text(e.venue),
      segment,
      segments: eventSegments,
      tradeFocus: str(e.tradeFocus),
      format: typeById.get(relId(e.eventType) ?? '') ?? '',
      audience: str(e.audience),
      exhibitFloor: str(e.exhibitFloor),
      laborModel: str(e.laborModel),
      organizer: str(e.organizer),
      expectedAttendance: text(e.expectedAttendance),
      websiteUrl: text(e.websiteUrl),
      coverageUrl: text(e.coverageUrl),
      partnerType: e.partnerType,
      about: str(e.about),
      image: mediaRef(e.image),
      // The hub only renders for media partners; drop it otherwise.
      hubBlurb: isPartner ? text(e.hubBlurb) : null,
      // Stories need a headline; videos need something to play; photos need a file.
      // Anything else would only show a placeholder, so it's left out.
      news: isPartner
        ? (e.news ?? []).flatMap((n, i) =>
            hasContent(n.title)
              ? [
                  {
                    id: n.id ?? `${id}-news-${i}`,
                    date: n.date,
                    tag: str(n.tag),
                    title: (n.title ?? '').trim(),
                    excerpt: str(n.excerpt),
                    url: text(n.url),
                  },
                ]
              : [],
          )
        : [],
      videos: isPartner
        ? (e.videos ?? []).flatMap((v, i) => {
            // Only links src/lib/video.ts can play (YouTube, Vimeo or a video file).
            const embedUrl = parseVideoUrl(v.embedUrl) ? text(v.embedUrl) : null
            return embedUrl
              ? [
                  {
                    id: v.id ?? `${id}-video-${i}`,
                    title: str(v.title),
                    who: str(v.who),
                    duration: str(v.duration),
                    embedUrl,
                    thumbnail: mediaRef(v.thumbnail),
                  },
                ]
              : []
          })
        : [],
      gallery: isPartner
        ? (e.gallery ?? []).flatMap((g, i) => {
            const image = mediaRef(g.image)
            const caption = str(g.caption)
            return image
              ? [
                  {
                    id: g.id ?? `${id}-photo-${i}`,
                    caption,
                    // Alt text is optional: else "Photo from {event}" (the caption shows beside it).
                    image: {
                      ...image,
                      alt: text(image.alt) ?? `Photo from ${e.name?.trim() || 'the event'}`,
                    },
                    highlight: Boolean(g.highlight),
                  },
                ]
              : []
          })
        : [],
      notifyAttendees: e.notifyAttendees !== false,
      featured: Boolean(e.featured),
      featuredOrder: typeof e.featuredOrder === 'number' ? e.featuredOrder : null,
      guide: eventGuide({
        fileUrl: mediaRef(e.eventGuide?.file)?.url,
        url: e.eventGuide?.url,
        buttonLabel: e.eventGuide?.buttonLabel,
      }),
      showOn: showOnFor(EVENT_SECTIONS, e.showOn, country),
      seo: seo(e),
      updatedAt: e.updatedAt,
    })
  }
  // Live site order: start date, then name; events with dates to be announced last.
  events.sort(compareByDate)
  const eventById = new Map(events.map((e) => [e.id, e]))

  const guides: Guide[] = guideDocs.docs.filter(availableHere).map((g: GuideDoc) => {
    const pinned = (g.pinned ?? []).flatMap((p) => {
      const event = eventById.get(relId(p.event) ?? '')
      return event ? [{ event, why: text(p.why) }] : []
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
      title: g.title ?? '',
      slug: g.slug ?? '',
      linkLabel: g.linkLabel ?? '',
      tag: g.tag ?? '',
      intro: str(g.intro),
      pinned,
      filter,
      items: resolveGuideItems(pinned, filter, events),
      isHomepageTop10: Boolean(g.isHomepageTop10),
      ranked: Boolean(g.ranked),
      seo: seo(g),
      updatedAt: g.updatedAt,
    }
  })

  // A banner with nothing to show (image banner without an image, text ad without a
  // headline) is left out.
  const bannerImage = (v: Rel<MediaDoc>): BannerImage | null => {
    const m = mediaRef(v)
    return m ? { url: m.url, width: m.width ?? null, height: m.height ?? null } : null
  }
  type BannerDoc = (typeof bannerDocs.docs)[number]
  // The homepage banner's type can be empty (its fields are conditional): image then.
  type BannerFields = Pick<
    BannerDoc,
    | 'alt'
    | 'brand'
    | 'logo'
    | 'logoSize'
    | 'wordmark'
    | 'headline'
    | 'body'
    | 'buttonLabel'
    | 'linkUrl'
    | 'newTab'
    | 'showLabel'
    | 'startDate'
    | 'endDate'
    | 'sponsor'
  > & { kind?: BannerDoc['kind'] | null; weight?: number | null }
  const sponsorById = new Map(
    sponsorDocs.docs.flatMap((d) => (text(d.name) ? [[String(d.id), text(d.name)!]] : [])),
  )
  const toBanner = (
    b: BannerFields,
    id: string,
    wide: Rel<MediaDoc>,
    narrow: Rel<MediaDoc>,
    name?: string | null,
  ): Banner | null => {
    const base = {
      id,
      linkUrl: text(b.linkUrl),
      newTab: Boolean(b.newTab),
      showLabel: b.showLabel !== false,
      startDate: day(b.startDate),
      endDate: day(b.endDate),
      weight: clampWeight(b.weight),
    }
    if (b.kind === 'text') {
      const headline = text(b.headline)
      if (!headline) return null
      // Logo image: alt text from the logo text if typed, else the sponsor's name, else
      // the image's own alt text.
      const logoImage = b.brand === 'logo' ? bannerImage(b.logo) : null
      const logoAlt =
        text(b.wordmark) ??
        sponsorById.get(relId(b.sponsor) ?? '') ??
        text(mediaById.get(relId(b.logo) ?? '')?.alt) ??
        ''
      const extra = {
        wordmark: logoImage ? '' : str(b.wordmark),
        logo: logoImage
          ? { image: logoImage, alt: logoAlt, size: b.logoSize ?? ('medium' as const) }
          : null,
        body: str(b.body),
        buttonLabel: str(b.buttonLabel),
      }
      return { ...base, kind: 'text', headline, ...extra }
    }
    const wideImage = bannerImage(wide)
    if (!wideImage) return null
    // Alt text is optional: the image's own, else the sponsor's name, else the
    // banner's (internal) name.
    const sponsorName = sponsorById.get(relId(b.sponsor) ?? '')
    const alt = text(b.alt) ?? text(mediaRef(wide)?.alt) ?? sponsorName ?? text(name) ?? ''
    return { ...base, kind: 'image', wideImage, sidebarImage: bannerImage(narrow), alt }
  }
  // Only the banners available on this site.
  const banners = bannerDocs.docs.flatMap((b) =>
    availableHere(b) ? (toBanner(b, String(b.id), b.wideImage, b.sidebarImage, b.name) ?? []) : [],
  )
  const hb = home.homepageBanner
  const homepageBanner: HomepageBanner = {
    mode: hb?.mode === 'hidden' || hb?.mode === 'site' ? hb.mode : 'custom',
    banner: hb ? toBanner(hb, 'homepage', hb.desktopImage, hb.mobileImage) : null,
    fallbackOutsideDates: Boolean(hb?.fallbackOutsideDates),
  }

  return {
    locale,
    segments,
    regions,
    cities,
    events,
    guides,
    banners,
    home: {
      heroEvent: eventById.get(relId(home.heroEvent) ?? '') ?? null,
      heroBadge: str(home.heroBadge),
      quickLinks: (home.quickLinks ?? []).flatMap((l) =>
        hasContent(l.label) && hasContent(l.path)
          ? [{ label: l.label.trim(), path: l.path.trim() }]
          : [],
      ),
      featuredCities: (home.featuredCities ?? []).flatMap((c) => {
        const city = cityById.get(relId(c) ?? '')
        return city?.available ? [city] : []
      }),
      showOn: showOnFor(HOME_SECTIONS, home.showOn, country),
      copy: {
        hero: withDefaults(HOME_COPY.hero, home.heroCopy, ['title']),
        featured: withDefaults(HOME_COPY.featured, home.featuredCopy, ['title']),
        sections: withDefaults(HOME_COPY.sections, home.sectionCopy, [
          'top10Title',
          'segmentsTitle',
          'upcomingTitle',
          'statesTitle',
          'monthsTitle',
        ]),
      },
      homepageBanner,
      runEvent: runEventBlock(home.runEvent, country, locale, hubSpotForms(site.hubspotForms)),
    },
    // Fresh database before the seed: fall back to the reference settings.
    site: !site.siteName
      ? { ...SITE_SETTINGS, showOn: showOnFor(SITE_SECTIONS, null, country) }
      : {
          siteName: site.siteName,
          titleTemplate: site.titleTemplate ?? '',
          defaultTitle: site.defaultTitle ?? '',
          defaultDescription: site.defaultDescription ?? '',
          organization: { ...site.organization, name: site.organization.name ?? '' },
          galleryAspectRatio: site.galleryAspectRatio ?? DEFAULT_GALLERY_RATIO,
          galleryInitialCount: site.galleryInitialCount ?? DEFAULT_GALLERY_INITIAL,
          galleryBatchSize: site.galleryBatchSize ?? DEFAULT_GALLERY_BATCH,
          postalAddress: text(site.postalAddress),
          showOn: showOnFor(SITE_SECTIONS, site.showOn, country),
        },
    pages: pageDocs.docs
      .filter(availableHere)
      .map((p) => ({ route: p.route, title: p.title ?? '', seo: seo(p) })),
    sitePages: await sitePages(sitePageDocs.docs.filter(availableHere), locale, seo),
    nav: navSettings(navDoc, locale),
  }
})

/**
 * Content pages for one site. A Canada body that was emptied in the editor (saved as
 * an empty editor, not left blank) shows the US text, as a blank one does.
 */
async function sitePages(
  docs: SitePageDoc[],
  locale: Locale,
  seo: (d: MetaDoc) => SeoFields | null,
): Promise<SitePage[]> {
  const emptyBody = docs.filter((d) => !hasRichText(d.body)).map((d) => d.id)
  const usBody = new Map<number, SitePageDoc['body']>()
  if (locale !== DEFAULT_LOCALE && emptyBody.length) {
    const payload = await getPayloadClient()
    const us = await payload.find({
      collection: 'site-pages',
      pagination: false,
      depth: 0,
      overrideAccess: false,
      locale: DEFAULT_LOCALE,
      draft: false,
      where: { and: [{ _status: { equals: 'published' } }, { id: { in: emptyBody } }] },
    })
    for (const d of us.docs) usBody.set(d.id, d.body)
  }
  return docs.flatMap((d) => {
    const body = hasRichText(d.body) ? d.body : usBody.get(d.id)
    const title = str(d.title).trim()
    if (!title || !d.slug) return []
    return [
      {
        id: String(d.id),
        title,
        slug: d.slug,
        body: hasRichText(body) ? (body as SitePage['body']) : null,
        seo: seo(d),
        updatedAt: d.updatedAt,
      },
    ]
  })
}
