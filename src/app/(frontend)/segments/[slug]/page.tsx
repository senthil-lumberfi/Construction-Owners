import type { Metadata } from 'next'

import { MonthGroupedList } from '@/components/EventList'
import { BannerSlot } from '@/components/BannerSlot'
import { ListingPage } from '@/components/ListingPage'
import { getEventsBySegment, getSegmentSlugs } from '@/lib/data'
import { plural } from '@/lib/format'
import { routes } from '@/lib/routes'
import { redirectOrNotFound } from '@/lib/redirects'
import { resolveSeo } from '@/lib/seo'
import { joinParts } from '@/lib/hasContent'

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

/** Segment landing (design `renderSegment`). Segments with no events show the empty state. */
export default async function SegmentPage({ params }: Props) {
  const { slug } = await params
  const data = await getEventsBySegment(slug)
  if (!data) return redirectOrNotFound(routes.segment(slug))
  const { segment, events } = data
  const banners = { page: 'segment', context: { segmentId: segment.id } } as const
  return (
    <ListingPage
      banners={banners}
      crumb="Segments"
      path={routes.segment(segment.slug)}
      title={`${segment.label} events in 2027`}
      intro={joinParts(
        [segment.description, `${plural(events.length, 'event')} on the calendar.`],
        ' ',
      )}
    >
      <MonthGroupedList events={events} mid={<BannerSlot {...banners} position="mid-page" />} />
    </ListingPage>
  )
}
