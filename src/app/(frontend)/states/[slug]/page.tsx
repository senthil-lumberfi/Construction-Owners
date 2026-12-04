import type { Metadata } from 'next'

import { MonthGroupedList } from '@/components/EventList'
import { BannerSlot } from '@/components/BannerSlot'
import { ListingPage } from '@/components/ListingPage'
import { getEventsByRegion, getRegionSlugs } from '@/lib/data'
import { plural } from '@/lib/format'
import { routes } from '@/lib/routes'
import { redirectOrNotFound } from '@/lib/redirects'
import { resolveSeo } from '@/lib/seo'
import { joinParts } from '@/lib/hasContent'

export const revalidate = 3600
// States/provinces with no events 404, but one that gets its first event renders
// on request (no redeploy needed).
export const dynamicParams = true

type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return (await getRegionSlugs()).map((slug) => ({ slug }))
}

function lead(name: string, count: number, cities: string[]) {
  const where = joinParts(cities)
  return `${plural(count, 'event')} in ${name} this year${where ? `, in ${where}` : ''}.`
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getEventsByRegion((await params).slug)
  if (!data) return {}
  const { region, events, cities } = data
  return resolveSeo(region.seo, {
    title: `Construction events in ${region.name}, 2027`,
    description: lead(
      region.name,
      events.length,
      cities.map((c) => c.name),
    ),
    path: routes.region(region.slug),
  })
}

/** State / province landing (design `renderState`). */
export default async function StatePage({ params }: Props) {
  const { slug } = await params
  const data = await getEventsByRegion(slug)
  if (!data) return redirectOrNotFound(routes.region(slug))
  const { region, events, cities } = data
  const banners = { page: 'state', context: { stateId: region.id } } as const
  return (
    <ListingPage
      banners={banners}
      crumb="States and provinces"
      path={routes.region(region.slug)}
      title={`Construction events in ${region.name}, 2027`}
      intro={lead(
        region.name,
        events.length,
        cities.map((c) => c.name),
      )}
    >
      <MonthGroupedList events={events} mid={<BannerSlot {...banners} position="mid-page" />} />
    </ListingPage>
  )
}
