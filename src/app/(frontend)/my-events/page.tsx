import type { Metadata } from 'next'

import { MyEvents } from '@/components/events/MyEvents'
import { getEvents, getGuides, getPageSeo } from '@/lib/data'
import { routes } from '@/lib/routes'
import type { Event } from '@/lib/types'
import { resolveSeo } from '@/lib/seo'

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageSeo('/my-events')
  const meta = await resolveSeo(page?.seo, {
    title: page?.title ?? 'My events',
    path: routes.myEvents(),
  })
  // Personal list: never indexed (also disallowed in robots.txt).
  return { ...meta, robots: { index: false, follow: true } }
}

/** The table needs summary fields only; leave the hub content out. */
function listFields(e: Event): Event {
  return { ...e, hubBlurb: null, news: [], videos: [], gallery: [], seo: null }
}

/** My events (live site `renderMine`). The list comes from the visitor's RSVPs. */
export default async function MyEventsPage() {
  const [events, guides] = await Promise.all([getEvents(), getGuides()])
  const top10 = guides.find((g) => g.isHomepageTop10)
  return (
    <div className="wrap page">
      <h1>My 2027 events</h1>
      <MyEvents
        events={events.map(listFields)}
        top10Href={top10 ? routes.guide(top10.slug) : null}
      />
    </div>
  )
}
