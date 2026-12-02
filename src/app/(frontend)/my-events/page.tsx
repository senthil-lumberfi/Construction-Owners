import type { Metadata } from 'next'

import { MyEvents } from '@/components/events/MyEvents'
import { getEvents, getGuides, getPageSeo, getSponsor } from '@/lib/data'
import { routes } from '@/lib/routes'
import type { Event } from '@/lib/types'

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageSeo('/my-events')
  return {
    title: page?.title ?? 'My events',
    alternates: { canonical: routes.myEvents() },
    robots: { index: false, follow: true },
  }
}

/** The guide file and table need summary fields only; leave the hub content out. */
function listFields(e: Event): Event {
  return { ...e, hubBlurb: null, news: [], videos: [], gallery: [], seo: null }
}

/** My events (live site `renderMine`). Phase 1: the list comes from localStorage. */
export default async function MyEventsPage() {
  const [events, guides, sponsor] = await Promise.all([
    getEvents(),
    getGuides(),
    getSponsor('event-sidebar'),
  ])
  const top10 = guides.find((g) => g.isHomepageTop10)
  return (
    <div className="wrap page">
      <h1>My 2027 events</h1>
      <MyEvents
        events={events.map(listFields)}
        sponsor={sponsor}
        top10Href={top10 ? routes.guide(top10.slug) : null}
      />
    </div>
  )
}
