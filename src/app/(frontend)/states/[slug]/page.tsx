import type { Metadata } from 'next'

import { MonthGroupedList } from '@/components/EventList'
import { ListingPage } from '@/components/ListingPage'
import { getEventsByRegion, getFeaturedCities, getRegionSlugs, getSponsor } from '@/lib/data'
import { plural } from '@/lib/format'
import { routes } from '@/lib/routes'
import { redirectOrNotFound } from '@/lib/redirects'
import { resolveSeo } from '@/lib/seo'

export const revalidate = 3600
// States/provinces with no events 404, but one that gets its first event renders
// on request (no redeploy needed).
export const dynamicParams = true

type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return (await getRegionSlugs()).map((slug) => ({ slug }))
}

function lead(name: string, count: number, cities: string[]) {
  return `${plural(count, 'event')} in ${name} this year, in ${cities.join(', ')}.`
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

/** State / province landing (live site `renderState`). */
export default async function StatePage({ params }: Props) {
  const { slug } = await params
  const data = await getEventsByRegion(slug)
  if (!data) return redirectOrNotFound(routes.region(slug))
  const { region, events, cities } = data
  const [featured, sponsor] = await Promise.all([getFeaturedCities(), getSponsor('listing')])
  const here = new Set(cities.map((c) => c.id))
  return (
    <ListingPage
      crumb="States and provinces"
      path={routes.region(region.slug)}
      title={`Construction events in ${region.name}, 2027`}
      lead={lead(
        region.name,
        events.length,
        cities.map((c) => c.name),
      )}
      related={featured
        .filter((c) => here.has(c.id))
        .map((c) => ({ href: routes.city(c.slug), label: `${c.name} construction events` }))}
    >
      <MonthGroupedList events={events} sponsor={sponsor} empty="No events listed here yet." />
    </ListingPage>
  )
}
