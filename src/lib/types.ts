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
import type { HomeCopy } from '@/data/copy'
import type { EventGuide } from '@/lib/event-guide'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import type { Locale } from '@/lib/locales'
import type { AutoColumnKey, AutoColumnSettings, NavLink } from '@/lib/nav'
import type { RunEventBlock } from '@/lib/run-event'
import type { SocialUrls } from '@/lib/social'
import type { EventSection, HomeSection, SiteSection } from '@/lib/sections'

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
  /** Shown in the homepage segment tiles. */
  showOnHomepage: boolean
  icon: SegmentIconKey
  sortOrder: number
  /** Available on the current site: gets a page and links. */
  available: boolean
  seo: SeoFields | null
}

export interface Region {
  id: ID
  /** e.g. NV, ON */
  code: string
  name: string
  country: CountryCode
  slug: string
  /** Available on the current site: gets a page and links. */
  available: boolean
  seo: SeoFields | null
}

export interface City {
  id: ID
  name: string
  slug: string
  region: Region
  tip: string | null
  /** Available on the current site: gets a page and links. */
  available: boolean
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
  /** YYYY-MM-DD (date only; no time zone). Both null while the dates are to be announced. */
  startDate: string | null
  endDate: string | null
  /** "Spring 2027": shown with "Dates to be announced", only while there are no dates. */
  timingNote: string | null
  datesConfirmed: boolean
  status: EventStatus
  /** null while the city is to be announced. */
  city: City | null
  /** The city's state or province (or the event's own when there's no city); sets the country. */
  region: Region | null
  /** null hides the venue line (the city still shows). */
  venue: string | null
  /** Main segment (the first of `segments`): colour, icon, tag, calendar row. */
  segment: Segment
  /** Every segment, main first; segment pages, filters and guides match any of them. */
  segments: Segment[]
  tradeFocus: string
  /** The event type's name ('' when none). */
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
  /** The guide button (Events → Event guide); null hides it. */
  guide: EventGuide | null
  /** Optional page sections shown on the current site. */
  showOn: Record<EventSection, boolean>
  seo: SeoFields | null
  updatedAt: string
}

/** An event whose dates are set (calendar, .ics, month pages, reminders). */
export type DatedEvent = Event & { startDate: string; endDate: string }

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
  /** Event id → device email (visitor id) → the site that RSVP was made on. */
  sites: Record<ID, Record<ID, Locale>>
}

/** A sponsor company (Marketing → Sponsors); banners can link to one. */
export interface Sponsor {
  id: ID
  name: string
  url: string | null
}

/**
 * The shape of a banner spot: full width (home, listing pages, under event pages) or
 * the event sidebar. On phones every spot is narrow.
 */
export type SpotShape = 'wide' | 'narrow'

interface BannerBase {
  id: ID
  linkUrl: string | null
  newTab: boolean
  /** Show the small "Sponsored" label. */
  showLabel: boolean
  startDate: string | null
  endDate: string | null
  /** 1–5: how often it is picked compared with the others (2 = twice as often as 1). */
  weight: number
}

/** Uploaded artwork: a wide image, and an optional square one for narrow spots. */
export interface ImageBanner extends BannerBase {
  kind: 'image'
  wideImage: BannerImage
  sidebarImage: BannerImage | null
  alt: string
}

/** Just what a banner needs from its image (sent to the browser). */
export interface BannerImage {
  url: string
  width: number | null
  height: number | null
}

/** The design's text ad: logo text or a logo image, headline, body and a button. */
export interface TextBanner extends BannerBase {
  kind: 'text'
  wordmark: string
  /** Shown instead of the logo text when the ad uses a logo image. */
  logo: { image: BannerImage; alt: string; size: LogoSize } | null
  headline: string
  body: string
  buttonLabel: string
}

/**
 * A text ad's logo image size: Small 40px, Medium 56px, Large 72px tall at most, or
 * Image size (the upload's own pixel size, narrowed only to fit the card).
 */
export type LogoSize = 'small' | 'medium' | 'large' | 'original'

export type Banner = ImageBanner | TextBanner

/** A spot that shows one set banner instead of rotating (the homepage's custom banner). */
export interface FixedBanner {
  banner: Banner
  /** Past the banner's dates, rotate the site-wide banners instead of showing nothing. */
  fallback: boolean
}

/** Home settings → Homepage banner: what the homepage's banner spot shows. */
export interface HomepageBanner {
  /** Hidden: nothing. Custom: the banner below. Site: the site-wide rotation. */
  mode: 'hidden' | 'custom' | 'site'
  /** The custom banner; null when it has nothing to show. */
  banner: Banner | null
  /** Outside the custom banner's dates, show the site-wide rotation instead of nothing. */
  fallbackOutsideDates: boolean
}

/** What the homepage spot does today (src/lib/banners.ts `homepageSpot`). */
export type HomepageSpot =
  | { show: 'nothing' }
  | { show: 'site' }
  /** `phone`: it fits phones too (a text ad, or an image ad with a mobile image). */
  | { show: 'custom'; fixed: FixedBanner; phone: boolean }

export interface HomeSettings {
  heroEvent: Event | null
  heroBadge: string
  quickLinks: { label: string; path: string }[]
  /** Cities with guide pages (live `CITY_GUIDES`); the footer "By city" column lists them first. */
  featuredCities: City[]
  /** Homepage wording (defaults from the design). */
  copy: HomeCopy
  /** Optional homepage sections shown on the current site. */
  showOn: Record<HomeSection, boolean>
  /** The current site's homepage banner (Canada inherits each field from the US). */
  homepageBanner: HomepageBanner
  /** "Run an event" block below Featured events; null when off or empty on this site. */
  runEvent: RunEventBlock | null
}

export interface SiteSettings {
  siteName: string
  titleTemplate: string
  defaultTitle: string
  defaultDescription: string
  organization: { name: string; url: string; logoPath: string }
  /** Shape of every media gallery tile. */
  galleryAspectRatio: GalleryRatio
  /** Media gallery photos shown before "Load more". */
  galleryInitialCount: number
  /** Photos added per "Load more" click. */
  galleryBatchSize: number
  /** Company postal address (one line per line); every email footer and the site footer. */
  postalAddress: string | null
  /** Page intros shown on the current site. */
  showOn: Record<SiteSection, boolean>
}

export interface PageSeo {
  route: string
  title: string
  seo: SeoFields | null
}

/** A published content page (Content → Pages) at /<slug>, in the site's locale. */
export interface SitePage {
  id: ID
  title: string
  slug: string
  /** Rich text (Lexical editor state); null when empty. */
  body: SerializedEditorState | null
  seo: SeoFields | null
  updatedAt: string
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
  showOn: Record<HomeSection, boolean>
  runEvent: RunEventBlock | null
}

/** The "Navigation & footer" global for one site (src/globals/Navigation.ts). */
export interface NavSettings {
  headerLinks: NavLink[]
  /** Editor-made footer columns, after the automatic ones. */
  footerColumns: { heading: string; links: NavLink[] }[]
  bottomLinks: NavLink[]
  /** Social profile links; empty ones are hidden. */
  social: SocialUrls
  /** Copyright line as typed ({year} not yet replaced); '' hides it. */
  copyright: string
  /** The footer's heading, subheading and small print; '' hides each. */
  footerHeading: string
  footerSubheading: string
  footerDisclaimer: string
  /** Under the forms; the words in [square brackets] link to the privacy policy. '' hides it. */
  formPrivacyNote: string
  autoColumns: Record<AutoColumnKey, AutoColumnSettings>
}

/** The footer's automatic columns (ordered and cut as set up) and its other settings. */
export interface FooterData {
  guides: Guide[]
  segments: Segment[]
  states: Region[]
  cities: City[]
  nav: NavSettings
}

export interface CalendarRow {
  segment: Segment
  events: DatedEvent[]
}
