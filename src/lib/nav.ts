/**
 * Header and footer links from the "Navigation & footer" global (src/globals/Navigation.ts):
 * link targets, URL checks and the automatic footer columns. Client-safe, no Payload.
 */
import { hasContent } from './hasContent.ts'
import { localizePath } from './locale-paths.ts'
import type { Locale } from './locales.ts'
import { routesFor } from './routes.ts'

/** Pages an editor can pick for a header link ("Page on this site"). */
export const SITE_PAGES = [
  { value: 'home', label: 'Home' },
  { value: 'events', label: 'All events' },
  { value: 'calendar', label: 'Calendar' },
  { value: 'my-events', label: 'My events' },
  { value: 'submit-event', label: 'Submit your event (form)' },
  { value: 'media-partner', label: 'Become a media partner (form)' },
] as const
export type SitePage = (typeof SITE_PAGES)[number]['value']

export function sitePageHref(page: string | null | undefined, locale: Locale): string | null {
  const routes = routesFor(locale)
  switch (page) {
    case 'home':
      return routes.home()
    case 'events':
      return routes.events()
    case 'calendar':
      return routes.calendar()
    case 'my-events':
      return routes.myEvents()
    case 'submit-event':
      return routes.submitEvent()
    case 'media-partner':
      return routes.mediaPartner()
  }
  return null
}

const URL_HELP =
  'Use a page on this site starting with / (for example /events), or a full link starting with https://. Email (mailto:) and phone (tel:) links work too.'

/** A path on this site ("/events"), not a protocol-relative link ("//other.site"). */
const isSitePath = (v: string) => v.startsWith('/') && !v.startsWith('//')

/** Payload validator for link URLs: required, a site path or a full http(s)/mailto/tel link. */
export function validateLinkUrl(value: string | null | undefined): true | string {
  if (!hasContent(value)) return 'Add a link.'
  const v = value!.trim()
  if (/\s/.test(v)) return 'A link can’t contain spaces. ' + URL_HELP
  if (isSitePath(v)) return true
  try {
    const u = new URL(v)
    if (u.protocol === 'mailto:' || u.protocol === 'tel:') return true
    if ((u.protocol === 'https:' || u.protocol === 'http:') && u.hostname.includes('.')) return true
  } catch {
    // Falls through to the message.
  }
  return URL_HELP
}

export interface NavLink {
  label: string
  href: string
  /** Opens in a new tab (target=_blank). */
  newTab: boolean
  /** Another site, an email or a phone link: a plain <a>, not a Next.js Link. */
  external: boolean
}

/**
 * A link as shown on `locale`'s site. Paths on this site get the site's prefix
 * (/events → /ca/events on the Canada site); other links are unchanged.
 */
export function resolveHref(url: string, locale: Locale): { href: string; external: boolean } {
  const v = url.trim()
  if (isSitePath(v)) return { href: localizePath(v, locale), external: false }
  return { href: v, external: true }
}

type RawLink = {
  label?: string | null
  linkType?: string | null
  page?: string | null
  url?: string | null
  newTab?: boolean | null
}

/** Stored links as site links; a link without a label or a target is left out. */
export function toNavLinks(rows: RawLink[] | null | undefined, locale: Locale): NavLink[] {
  return (rows ?? []).flatMap((row) => {
    const label = row.label?.trim()
    if (!label) return []
    const newTab = Boolean(row.newTab)
    if (row.linkType === 'page' || (!row.linkType && row.page && !row.url)) {
      const href = sitePageHref(row.page, locale)
      return href ? [{ label, href, newTab, external: false }] : []
    }
    if (!hasContent(row.url) || validateLinkUrl(row.url) !== true) return []
    return [{ label, newTab, ...resolveHref(row.url!, locale) }]
  })
}

/** "© {year} …" with the current year. */
export function copyrightLine(template: string | null | undefined, year: number): string {
  return (template ?? '').replace(/\{year\}/gi, String(year)).trim()
}

/* ---------------- automatic footer columns ---------------- */

export const AUTO_COLUMNS = ['guides', 'segments', 'states', 'cities'] as const
export type AutoColumnKey = (typeof AUTO_COLUMNS)[number]

export const COLUMN_SORTS = [
  { value: 'current', label: 'Site order' },
  { value: 'az', label: 'A–Z' },
  { value: 'events', label: 'Most events' },
] as const
export type ColumnSort = (typeof COLUMN_SORTS)[number]['value']

export interface AutoColumnSettings {
  show: boolean
  heading: string | null
  /** Most links shown; null: all. */
  maxItems: number | null
  sort: ColumnSort
  /** Ids left out of the column. */
  hide: string[]
  /** Ids shown first, in this order. */
  pin: string[]
}

export const DEFAULT_AUTO_COLUMN: AutoColumnSettings = {
  show: true,
  heading: null,
  maxItems: null,
  sort: 'current',
  hide: [],
  pin: [],
}

export interface ColumnItem {
  id: string
  /** Used for A–Z. */
  name: string
  /** Published events on the site, for "Most events". */
  events: number
}

/**
 * The items of an automatic column, in order: pinned ones first (in their order),
 * then the rest sorted, hidden ones left out, cut to the maximum. `items` are the
 * items available on the site, in the site's own order.
 */
export function columnItems<T extends ColumnItem>(items: T[], s: AutoColumnSettings): T[] {
  if (!s.show) return []
  const hidden = new Set(s.hide)
  const byId = new Map(items.map((i) => [i.id, i]))
  const pinned = [...new Set(s.pin)].flatMap((id) => {
    const item = byId.get(id)
    return item && !hidden.has(id) ? [item] : []
  })
  const pinnedIds = new Set(pinned.map((i) => i.id))
  const rest = items.filter((i) => !hidden.has(i.id) && !pinnedIds.has(i.id))
  if (s.sort === 'az') rest.sort((a, b) => a.name.localeCompare(b.name, 'en'))
  // Stable: equal counts keep the site order.
  if (s.sort === 'events') rest.sort((a, b) => b.events - a.events)
  const all = [...pinned, ...rest]
  return s.maxItems != null && s.maxItems >= 0 ? all.slice(0, s.maxItems) : all
}
