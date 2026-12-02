import type { Metadata } from 'next'

import { MonthGroupedList } from '@/components/EventList'
import { ListingPage } from '@/components/ListingPage'
import { getEventsBySegment, getSegmentSlugs, getSegments, getSponsor } from '@/lib/data'
import { plural } from '@/lib/format'
import { routes } from '@/lib/routes'
import { redirectOrNotFound } from '@/lib/redirects'
import { resolveSeo } from '@/lib/seo'

export const revalidate = 3600
// New segments added in Payload render on first request, without a redeploy.
export const dynamicParams = true

type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return (await getSegmentSlugs()).map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getEventsBySegment((await params).slug)
  if (!data) return {}
  return resolveSeo(data.segment.seo, {
    title: `${data.segment.label} events in 2027`,
    description: data.segment.description,
    path: routes.segment(data.segment.slug),
  })
}

/** Segment landing (live site `renderSegment`). Segments with no events show the empty state. */
export default async function SegmentPage({ params }: Props) {
  const { slug } = await params
  const data = await getEventsBySegment(slug)
  if (!data) return redirectOrNotFound(routes.segment(slug))
  const { segment, events } = data
  const [segments, sponsor] = await Promise.all([getSegments(), getSponsor('listing')])
  return (
    <ListingPage
      crumb="Segments"
      path={routes.segment(segment.slug)}
      title={`${segment.label} events in 2027`}
      lead={`${segment.description} ${plural(events.length, 'event')} on the calendar.`}
      related={segments
        .filter((s) => s.id !== segment.id)
        .map((s) => ({ href: routes.segment(s.slug), label: s.label }))}
    >
      <MonthGroupedList events={events} sponsor={sponsor} empty="No events listed here yet." />
    </ListingPage>
  )
}
