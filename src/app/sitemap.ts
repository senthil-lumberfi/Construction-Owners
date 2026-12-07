/**
 * Sitemap (spec §8): home, static pages, published events and the segment, state,
 * city, month and guide pages that have events. lastModified comes from updatedAt;
 * pages marked noindex or "not in sitemap" in Payload are left out. US site only
 * for now (content available in the US); the Canada site joins with hreflang later.
 */
import type { MetadataRoute } from 'next'

import {
  getCitiesWithEvents,
  getEvents,
  getGuides,
  getMonthCounts,
  getPageSeo,
  getRegionsWithCounts,
  getSegmentsWithCounts,
} from '@/lib/data'
import { DEFAULT_LOCALE } from '@/lib/locales'
import { routesFor } from '@/lib/routes'
import { inSitemap } from '@/lib/seo'
import { siteUrl } from '@/lib/site-url'
import type { Event } from '@/lib/types'

export const revalidate = 3600

const latest = (events: Event[]) =>
  events.reduce<string | undefined>((m, e) => (!m || e.updatedAt > m ? e.updatedAt : m), undefined)

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const locale = DEFAULT_LOCALE
  const routes = routesFor(locale)
  const base = siteUrl()
  const [events, segments, regions, cities, months, guides] = await Promise.all([
    getEvents(locale),
    getSegmentsWithCounts(locale),
    getRegionsWithCounts(locale),
    getCitiesWithEvents(locale),
    getMonthCounts(locale),
    getGuides(locale),
  ])
  const all = latest(events)
  const entry = (
    path: string,
    lastModified?: string,
    priority = 0.6,
  ): MetadataRoute.Sitemap[number] => ({
    url: `${base}${path}`,
    lastModified,
    priority,
  })

  const out: MetadataRoute.Sitemap = []
  for (const [path, priority] of [
    [routes.home(), 1],
    [routes.events(), 0.9],
    [routes.calendar(), 0.8],
  ] as const) {
    const page = await getPageSeo(locale, path)
    if (inSitemap(page?.seo)) out.push(entry(path, all, priority))
  }
  for (const e of events)
    if (inSitemap(e.seo)) out.push(entry(routes.event(e.slug), e.updatedAt, 0.8))
  for (const { item, count } of segments) {
    if (!count || !inSitemap(item.seo)) continue
    out.push(
      entry(routes.segment(item.slug), latest(events.filter((e) => e.segment.id === item.id))),
    )
  }
  for (const { item } of regions) {
    if (!inSitemap(item.seo)) continue
    out.push(entry(routes.region(item.slug), latest(events.filter((e) => e.region.id === item.id))))
  }
  for (const c of cities) {
    if (!inSitemap(c.seo)) continue
    out.push(entry(routes.city(c.slug), latest(events.filter((e) => e.city.id === c.id))))
  }
  for (const m of months) out.push(entry(routes.month(m.slug), all, 0.5))
  for (const g of guides) {
    if (!g.items.length || !inSitemap(g.seo)) continue
    out.push(
      entry(
        routes.guide(g.slug),
        [g.updatedAt, latest(g.items.map((i) => i.event))].filter(Boolean).sort().at(-1),
        0.7,
      ),
    )
  }
  return out
}
