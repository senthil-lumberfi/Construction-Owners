/**
 * Domain types returned by src/lib/data.ts. They mirror the Payload collections in
 * spec §5 as they will come back from the Local API at depth 1 (relationships
 * populated), so pages and components do not change when Phase 2 swaps the source.
 * Client-safe (types only).
 */
import type { SegmentIconKey } from '@/components/icons'
import type { CountryCode } from '@/data/types'
import type { Role } from '@/data/options'
import type { GalleryRatio } from '@/lib/gallery-layout'
import type { HomeCopy, PlanningGuideCopy } from '@/data/copy'
import type { SocialUrls } from '@/lib/social'

export type ID = string

/** `@payloadcms/plugin-seo` meta group plus our extra fields. */
export interface SeoFields {
  title?: string | null
  description?: string | null
  image?: MediaRef | null
  canonicalURL?: string | null
  noindex?: boolean | null
  includeInSitemap?: boolean | null
}

/** A generated image size (Payload `upload.imageSizes`, WebP). */
export interface MediaSize {
  url: string
  width: number
}

export interface MediaRef {
  url: string
  alt: string
  width?: number | null
  height?: number | null
  /** Focal point in % (0–100) from the editor; the crop centre for tiles. */
  focalX?: number | null
  focalY?: number | null
  /** Smaller copies, narrowest first (thumb 400, card 800, large 1600 px). */
  sizes?: MediaSize[]
}

export interface Segment {
  id: ID
  label: string
  slug: string
  description: string
  /** Hex color, admin-editable. */
  color: string
  /** Dark text on the color (e.g. electrical). */
  lightBackground: boolean
  icon: SegmentIconKey
  sortOrder: number
  seo: SeoFields | null
}

export interface Region {
  id: ID
  /** e.g. NV, ON */
  code: string
  name: string
  country: CountryCode
  slug: string
  seo: SeoFields | null
}

export interface City {
  id: ID
  name: string
  slug: string
  region: Region
  tip: string | null
  seo: SeoFields | null
}

export interface NewsItem {
  id: ID
  date: string
  tag: string
  title: string
  excerpt: string
  url: string | null
}

export interface VideoItem {
  id: ID
  title: string
  who: string
  duration: string
  /** YouTube or Vimeo link, or a video file, as pasted (parsed by src/lib/video.ts). Videos without one aren't shown. */
  embedUrl: string | null
  thumbnail: MediaRef | null
}

export interface GalleryItem {
  id: ID
  /** Empty when the editor left it out. */
  caption: string
  image: MediaRef | null
  /** Shown in a large tile (see src/lib/gallery-layout.ts). */
  highlight: boolean
}

export type PartnerType = 'none' | 'partner' | 'coverage'
export type EventStatus = 'scheduled' | 'cancelled'

export interface Event {
  id: ID
  name: string
  slug: string
  /** YYYY-MM-DD (date only; no time zone) */
  startDate: string
  endDate: string
  datesConfirmed: boolean
  status: EventStatus
  city: City
  region: Region
  /** null hides the venue line (the city still shows). */
  venue: string | null
  segment: Segment
  tradeFocus: string
  format: string
  audience: string
  exhibitFloor: string
  laborModel: string
  organizer: string
  /** Organizer's own figure, e.g. "12,000+ attendees"; null hides it. */
  expectedAttendance: string | null
  websiteUrl: string | null
  coverageUrl: string | null
  partnerType: PartnerType
  about: string
  image: MediaRef | null
  /** Media hub tab; only meaningful when partnerType = 'partner'. */
  hubBlurb: string | null
  news: NewsItem[]
  videos: VideoItem[]
  gallery: GalleryItem[]
  notifyAttendees: boolean
  /** Shown in the homepage "Featured events" section. */
  featured: boolean
  /** Lower first; null sorts after numbered ones, by date. */
  featuredOrder: number | null
  /** Uploaded PDF that replaces the automatic planning guide. */
  guidePdf: MediaRef | null
  seo: SeoFields | null
  updatedAt: string
}

export interface GuidePin {
  event: Event
  /** Optional "why it made the list" blurb (Top 10); falls back to the audience. */
  why: string | null
}

export interface GuideItem {
  event: Event
  why: string | null
}

export type GuideLaborFilter = 'any' | 'union' | 'merit-shop'

export interface GuideFilter {
  /** Empty = any */
  segments: ID[]
  countries: CountryCode[]
  regions: ID[]
  labor: GuideLaborFilter
  formatContains: string | null
  largeExpoOnly: boolean
}

export interface Guide {
  id: ID
  title: string
  slug: string
  linkLabel: string
  tag: string
  intro: string
  /** Manual override: when set, the guide lists exactly these, in this order. */
  pinned: GuidePin[]
  /** Selection rule used when nothing is pinned. */
  filter: GuideFilter
  /** Resolved, numbered list (published events only). */
  items: GuideItem[]
  showInFooter: boolean
  isHomepageTop10: boolean
  /** Numbered list with rank numbers; otherwise by date, grouped by month. */
  ranked: boolean
  seo: SeoFields | null
  updatedAt: string
}

/** An email used on this device: visitor id and the masked address (n***@gmail.com). */
export interface DeviceEmail {
  id: ID
  masked: string
}

/** Going state for every email on this device (from /api/visitor and the actions). */
export interface DeviceState {
  /** Events any email on this device is going to. */
  going: ID[]
  /** Event id → the device emails (visitor ids) going to it. */
  goingBy: Record<ID, ID[]>
  emails: DeviceEmail[]
}

/** A sponsor company (Marketing → Sponsors); banners can link to one. */
export interface Sponsor {
  id: ID
  name: string
  url: string | null
}

/** Page types a banner can target (Marketing → Banners, "Show on page types"). */
export type BannerPage =
  | 'home'
  | 'events'
  | 'event'
  | 'segment'
  | 'state'
  | 'city'
  | 'month'
  | 'guide'
  | 'calendar'
  | 'my-events'

/** Slots in the page templates. */
export type BannerPosition = 'below-hero' | 'mid-page' | 'above-footer' | 'event-sidebar'

/** "Only these specific items": ids per kind (empty = every page of the ticked types). */
export interface BannerTargets {
  events: ID[]
  segments: ID[]
  states: ID[]
  cities: ID[]
  guides: ID[]
}

/** The page a slot is on; ids are matched against the banner's specific items. */
export interface BannerContext {
  eventId?: ID
  segmentId?: ID
  stateId?: ID
  cityId?: ID
  guideId?: ID
}

interface BannerBase {
  id: ID
  name: string
  linkUrl: string | null
  newTab: boolean
  /** Show the small "Sponsored" label. */
  showLabel: boolean
  active: boolean
  startDate: string | null
  endDate: string | null
  /** Higher shows first. */
  priority: number
  createdAt: string
  pages: BannerPage[]
  targets: BannerTargets
  /** 'default' = the design's spot for each page type. */
  position: BannerPosition | 'default'
}

/** An uploaded banner image (desktop, optional mobile). */
export interface ImageBanner extends BannerBase {
  kind: 'image'
  desktopImage: MediaRef
  mobileImage: MediaRef | null
  alt: string
}

/** The design's text ad: logo text, headline, body and a button. */
export interface TextBanner extends BannerBase {
  kind: 'text'
  wordmark: string
  headline: string
  body: string
  buttonLabel: string
}

export type Banner = ImageBanner | TextBanner

export interface HomeSettings {
  heroEvent: Event | null
  heroBadge: string
  quickLinks: { label: string; path: string }[]
  /** Cities with guide pages (live `CITY_GUIDES`): footer shows the first 9, landings link them. */
  featuredCities: City[]
  /** Footer "By state and province" links, in this order (HTML `FOOT_STATES`). */
  footerStates: Region[]
  /** Homepage wording (defaults from the design). */
  copy: HomeCopy
}

export interface SiteSettings {
  siteName: string
  titleTemplate: string
  defaultTitle: string
  defaultDescription: string
  organization: { name: string; url: string; logoPath: string }
  footerHeading: string
  footerSubheading: string
  footerDisclaimer: string
  /** Automatic planning guide wording (HTML `downloadGuide`). */
  planningGuide: PlanningGuideCopy
  /** Shape of every media gallery tile. */
  galleryAspectRatio: GalleryRatio
  /** Media gallery photos shown before "Load more". */
  galleryInitialCount: number
  /** Photos added per "Load more" click. */
  galleryBatchSize: number
  /** Company postal address (one line per line); every email footer and the site footer. */
  postalAddress: string | null
  /** Social profile links; empty ones are hidden. */
  social: SocialUrls
  /** Several banners fit one slot: highest priority, or one at random. */
  bannerRotation: 'priority' | 'random'
}

export interface PageSeo {
  route: string
  title: string
  seo: SeoFields | null
}

/* ---------- query shapes ---------- */

export interface EventFilters {
  /** Free text: name, city, organizer, venue, state name/code, segment label, trade focus. */
  q?: string
  /** Segment slug */
  segment?: string
  /** Region slug */
  region?: string
  /** Month slug ("january") or 0-based index */
  month?: string | number
  /** Restrict to these event ids ("Only my events"). */
  ids?: ID[]
}

export interface WithCount<T> {
  item: T
  count: number
}

export interface MonthCount {
  /** 0-based */
  index: number
  name: string
  short: string
  slug: string
  count: number
}

export interface GoingSummary {
  total: number
  /** Count per role (live "Who's going" lists each role, most first). Never names. */
  byRole: Record<Role, number>
}

export interface HomeData {
  eventCount: number
  hero: { event: Event; badge: string } | null
  quickLinks: { label: string; path: string }[]
  /** "Featured events": featured, by featuredOrder then date. */
  featured: Event[]
  copy: HomeCopy
  top10: Guide | null
  segments: WithCount<Segment>[]
  upcoming: Event[]
  regions: WithCount<Region>[]
  months: MonthCount[]
}

export interface FooterData {
  guides: Guide[]
  segments: Segment[]
  states: Region[]
  cities: City[]
}

export interface CalendarRow {
  segment: Segment
  events: Event[]
}
