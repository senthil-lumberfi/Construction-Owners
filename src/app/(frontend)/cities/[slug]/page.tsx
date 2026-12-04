import type { Metadata } from 'next'

import { MonthGroupedList } from '@/components/EventList'
import { BannerSlot } from '@/components/BannerSlot'
import { ListingPage } from '@/components/ListingPage'
import { getCitySlugs, getEventsByCity } from '@/lib/data'
import { plural } from '@/lib/format'
import { routes } from '@/lib/routes'
import type { City } from '@/lib/types'
import { redirectOrNotFound } from '@/lib/redirects'
import { resolveSeo } from '@/lib/seo'
import { joinParts } from '@/lib/hasContent'

export const revalidate = 3600
// Cities with no events 404; a city that gets its first event renders on request.
export const dynamicParams = true

type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return (await getCitySlugs()).map((slug) => ({ slug }))
}

function lead(city: City, count: number) {
  const text = `${plural(count, 'construction event', 'construction events')} in ${city.name}, ${city.region.name} in 2027.`
  return joinParts([text, city.tip], ' ')
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getEventsByCity((await params).slug)
  if (!data) return {}
  return resolveSeo(data.city.seo, {
    title: `${data.city.name} construction events and trade shows, 2027`,
    description: lead(data.city, data.events.length),
    path: routes.city(data.city.slug),
  })
}

/** City landing (design `renderCity`). The travel tip shows only where one is set. */
export default async function CityPage({ params }: Props) {
  const { slug } = await params
  const data = await getEventsByCity(slug)
  if (!data) return redirectOrNotFound(routes.city(slug))
  const { city, events } = data
  const banners = { page: 'city', context: { cityId: city.id } } as const
  return (
    <ListingPage
      banners={banners}
      crumb="Cities"
      path={routes.city(city.slug)}
      title={`${city.name} construction events and trade shows, 2027`}
      intro={lead(city, events.length)}
    >
      <MonthGroupedList events={events} mid={<BannerSlot {...banners} position="mid-page" />} />
    </ListingPage>
  )
}
