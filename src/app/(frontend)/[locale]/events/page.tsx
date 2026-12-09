import type { Metadata } from 'next'

import { BannerSpot } from '@/components/banners/BannerSpot'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { EventsBrowser, type BrowserFilters } from '@/components/events/EventsBrowser'
import { MONTH_SLUGS } from '@/data/options'
import { getBreadcrumbs } from '@/lib/breadcrumbs'
import { getTranslations } from 'next-intl/server'

import { getEvents, getPageSeo } from '@/lib/data'
import { routesFor } from '@/lib/routes'
import type { Event, Region, Segment } from '@/lib/types'
import { resolveSeo } from '@/lib/seo'
import { pageKey } from '@/lib/indexable'
import { siteLocale } from '@/lib/site-locale'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/events'>): Promise<Metadata> {
  const locale = await siteLocale(params)
  const [page, t] = await Promise.all([
    getPageSeo(locale, '/events'),
    getTranslations({ locale, namespace: 'eventsPage' }),
  ])
  // Filtered URLs (?q=…) all canonicalize to /events (spec §8).
  return resolveSeo(page?.seo, {
    locale,
    title: page?.title ?? t('title'),
    path: routesFor(locale).events(),
    key: pageKey.events,
  })
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''

/** The list rows only need the summary fields; leave the long text out of the payload. */
function listFields(e: Event): Event {
  return { ...e, about: '', hubBlurb: null, news: [], videos: [], gallery: [], seo: null }
}

/** The distinct values of `pick` across `events`, by id. */
function distinct<T extends { id: string }>(
  events: Event[],
  pick: (e: Event) => T | T[] | null,
): T[] {
  const all = events.flatMap((e) => pick(e) ?? [])
  return [...new Map(all.map((v) => [v.id, v])).values()]
}

/**
 * All events (design `renderEvents`). Dynamic: reads the filters from the URL. The
 * segment and state choices come from this site's events, so every choice matches.
 */
export default async function EventsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: SearchParams
}) {
  const locale = await siteLocale(params)
  const sp = await searchParams
  const [events, t] = await Promise.all([
    getEvents(locale),
    getTranslations({ locale, namespace: 'eventsPage' }),
  ])
  const segments = distinct<Segment>(events, (e) => e.segments).sort(
    (a, b) => a.sortOrder - b.sortOrder,
  )
  const states = distinct<Region>(events, (e) => e.region)
    .map((r) => ({ slug: r.slug, name: r.name }))
    .sort((a, b) => a.name.localeCompare(b.name))

  // Ignore values that don't match a real option, so the selects never show a blank choice.
  const segment = one(sp.segment)
  const state = one(sp.state)
  const month = one(sp.month).toLowerCase()
  const initial: BrowserFilters = {
    q: one(sp.q),
    segment: segments.some((s) => s.slug === segment) ? segment : '',
    state: states.some((s) => s.slug === state) ? state : '',
    month: MONTH_SLUGS.includes(month) ? month : '',
    mine: one(sp.mine) === '1',
  }

  return (
    <div className="wrap">
      <div className="page-h" style={{ paddingBottom: 0 }}>
        <Breadcrumbs crumbs={getBreadcrumbs('events', undefined, locale)} />
        <h1 className="display">{t('title')}</h1>
        <p>{t('intro')}</p>
      </div>
      <EventsBrowser
        // A real navigation to /events (nav link, home search) resets the filters.
        key={JSON.stringify(initial)}
        events={events.map(listFields)}
        segments={segments.map((s) => ({ slug: s.slug, label: s.label }))}
        states={states}
        initial={initial}
        mid={<BannerSpot locale={locale} />}
      />
    </div>
  )
}
