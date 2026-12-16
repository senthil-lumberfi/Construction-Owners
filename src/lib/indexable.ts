import 'server-only'

/**
 * The pages each site offers to search engines (spec §8, Phase 4): home, all events,
 * calendar, published events, the segment, state, city, month and guide pages that
 * have events, and published content pages (Content → Pages). Pages marked noindex,
 * "not in sitemap", or with a custom canonical pointing elsewhere are left out.
 *
 * Every page has a key shared by both sites (an event is `events:<id>` on each), so
 * the sitemap and the hreflang links pair the same page on the US and Canada sites.
 */
import { cache } from 'react'

import {
  getCitiesWithEvents,
  getEvents,
  getGuides,
  getMonthCounts,
  getPageSeo,
  getRegionsWithCounts,
  getSegmentsWithCounts,
  getSitePages,
} from './data'
import { absUrl, type LocalePaths } from './hreflang'
import type { DocKind } from './locale-paths'
import { LOCALE_CODES, type Locale } from './locales'
import { routesFor } from './routes'
import { siteUrl } from './site-url'
import type { Event, ID, SeoFields } from './types'

export const pageKey = {
  home: 'home',
  events: 'events',
  calendar: 'calendar',
  month: (slug: string) => `months:${slug}`,
  doc: (kind: DocKind, id: ID) => `${kind}:${id}`,
  sitePage: (id: ID) => `site-pages:${id}`,
}

export interface IndexablePage {
  path: string
  lastModified?: string
  priority: number
}

/** May this page be offered to search engines at `path`? */
export function isIndexable(seo: SeoFields | null | undefined, path: string): boolean {
  if (seo?.noindex || seo?.includeInSitemap === false) return false
  const canonical = seo?.canonicalURL?.trim()
  if (!canonical) return true
  const base = siteUrl()
  return absUrl(base, canonical) === absUrl(base, path)
}

const latest = (events: Event[]) =>
  events.reduce<string | undefined>((m, e) => (!m || e.updatedAt > m ? e.updatedAt : m), undefined)

/** `locale`'s indexable pages by key. */
export const indexablePages = cache(async (locale: Locale): Promise<Map<string, IndexablePage>> => {
  const routes = routesFor(locale)
  const [events, segments, regions, cities, months, guides, sitePages] = await Promise.all([
    getEvents(locale),
    getSegmentsWithCounts(locale),
    getRegionsWithCounts(locale),
    getCitiesWithEvents(locale),
    getMonthCounts(locale),
    getGuides(locale),
    getSitePages(locale),
  ])
  const all = latest(events)
  const out = new Map<string, IndexablePage>()
  const add = (
    key: string,
    seo: SeoFields | null | undefined,
    path: string,
    lastModified: string | undefined,
    priority = 0.6,
  ) => {
    if (isIndexable(seo, path)) out.set(key, { path, lastModified, priority })
  }

  for (const [name, priority] of [
    ['home', 1],
    ['events', 0.9],
    ['calendar', 0.8],
  ] as const) {
    // Page SEO is keyed by the US path ("/", "/events", "/calendar").
    const usPath = routesFor('us')[name]()
    add(pageKey[name], (await getPageSeo(locale, usPath))?.seo, routes[name](), all, priority)
  }
  for (const e of events) {
    add(pageKey.doc('events', e.id), e.seo, routes.event(e.slug), e.updatedAt, 0.8)
  }
  for (const { item, count } of segments) {
    if (!count) continue
    const own = events.filter((e) => e.segments.some((s) => s.id === item.id))
    add(pageKey.doc('segments', item.id), item.seo, routes.segment(item.slug), latest(own))
  }
  for (const { item } of regions) {
    const own = events.filter((e) => e.region?.id === item.id)
    add(pageKey.doc('regions', item.id), item.seo, routes.region(item.slug), latest(own))
  }
  for (const c of cities) {
    const own = events.filter((e) => e.city?.id === c.id)
    add(pageKey.doc('cities', c.id), c.seo, routes.city(c.slug), latest(own))
  }
  for (const m of months) add(pageKey.month(m.slug), null, routes.month(m.slug), all, 0.5)
  for (const g of guides) {
    if (!g.items.length) continue
    const updated = [g.updatedAt, latest(g.items.map((i) => i.event))].filter(Boolean).sort().at(-1)
    add(pageKey.doc('guides', g.id), g.seo, routes.guide(g.slug), updated, 0.7)
  }
  // Content pages (privacy policy…): published ones with some text.
  for (const p of sitePages) {
    if (p.body) add(pageKey.sitePage(p.id), p.seo, routes.page(p.slug), p.updatedAt, 0.3)
  }
  return out
})

/**
 * The page `key` on each site where it's indexable, or null when it isn't
 * indexable on `locale`'s site (no hreflang for pages kept out of search).
 */
export async function alternatesFor(key: string, locale: Locale): Promise<LocalePaths | null> {
  const maps = await Promise.all(LOCALE_CODES.map((l) => indexablePages(l)))
  if (!maps[LOCALE_CODES.indexOf(locale)].has(key)) return null
  const paths: LocalePaths = {}
  LOCALE_CODES.forEach((l, i) => {
    const page = maps[i].get(key)
    if (page) paths[l] = page.path
  })
  return paths
}
