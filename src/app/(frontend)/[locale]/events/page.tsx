import type { Metadata } from 'next'

import { BannerSpot } from '@/components/banners/BannerSpot'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { EventsBrowser, type BrowserFilters } from '@/components/events/EventsBrowser'
import { MONTH_SLUGS } from '@/data/options'
import { getBreadcrumbs } from '@/lib/breadcrumbs'
import { getEvents, getPageSeo, getRegionsWithCounts, getSegments } from '@/lib/data'
import { routes } from '@/lib/routes'
import type { Event } from '@/lib/types'
import { resolveSeo } from '@/lib/seo'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageSeo('/events')
  // Filtered URLs (?q=…) all canonicalize to /events (spec §8).
  return resolveSeo(page?.seo, {
    title: page?.title ?? 'All 2027 construction events',
    path: routes.events(),
  })
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''

/** The list rows only need the summary fields; leave the long text out of the payload. */
function listFields(e: Event): Event {
  return { ...e, about: '', hubBlurb: null, news: [], videos: [], gallery: [], seo: null }
}

/** All events (design `renderEvents`). Dynamic: reads the filters from the URL. */
export default async function EventsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams
  const [events, segments, regions] = await Promise.all([
    getEvents(),
    getSegments(),
    getRegionsWithCounts(),
  ])
  const states = regions
    .map((r) => ({ slug: r.item.slug, name: r.item.name }))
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
        <Breadcrumbs crumbs={getBreadcrumbs('events')} />
        <h1 className="display">All 2027 construction events</h1>
        <p>
          Every event in the hub, by month. Filter by segment, state or month, or search for an
          association.
        </p>
      </div>
      <EventsBrowser
        // A real navigation to /events (nav link, home search) resets the filters.
        key={JSON.stringify(initial)}
        events={events.map(listFields)}
        segments={segments.map((s) => ({ slug: s.slug, label: s.label }))}
        states={states}
        initial={initial}
        mid={<BannerSpot />}
      />
    </div>
  )
}
