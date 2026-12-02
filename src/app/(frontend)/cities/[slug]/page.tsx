import type { Metadata } from 'next'

import { MonthGroupedList } from '@/components/EventList'
import { ListingPage } from '@/components/ListingPage'
import { getCitySlugs, getEventsByCity, getFeaturedCities, getSponsor } from '@/lib/data'
import { plural } from '@/lib/format'
import { routes } from '@/lib/routes'
import type { City } from '@/lib/types'
import { redirectOrNotFound } from '@/lib/redirects'
import { resolveSeo } from '@/lib/seo'

export const revalidate = 3600
// Cities with no events 404; a city that gets its first event renders on request.
export const dynamicParams = true

type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return (await getCitySlugs()).map((slug) => ({ slug }))
}

function lead(city: City, count: number) {
  const text = `${plural(count, 'construction event', 'construction events')} in ${city.name}, ${city.region.name} in 2027.`
  return city.tip ? `${text} ${city.tip}` : text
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

/** City landing (live site `renderCity`). */
export default async function CityPage({ params }: Props) {
  const { slug } = await params
  const data = await getEventsByCity(slug)
  if (!data) return redirectOrNotFound(routes.city(slug))
  const { city, events } = data
  const [featured, sponsor] = await Promise.all([getFeaturedCities(), getSponsor('listing')])
  return (
    <ListingPage
      crumb="Cities"
      path={routes.city(city.slug)}
      title={`${city.name} construction events and trade shows, 2027`}
      lead={lead(city, events.length)}
      related={[
        { href: routes.region(city.region.slug), label: `All events in ${city.region.name}` },
        ...featured
          .filter((c) => c.id !== city.id)
          .slice(0, 6)
          .map((c) => ({ href: routes.city(c.slug), label: c.name })),
      ]}
    >
      <MonthGroupedList events={events} sponsor={sponsor} empty="No events listed here yet." />
    </ListingPage>
  )
}
