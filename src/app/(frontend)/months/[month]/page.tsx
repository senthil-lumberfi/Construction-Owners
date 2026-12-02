import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { MonthGroupedList } from '@/components/EventList'
import { ListingPage } from '@/components/ListingPage'
import { getEventsByMonth, getMonthCounts, getMonthSlugs, getSponsor } from '@/lib/data'
import { plural } from '@/lib/format'
import { routes } from '@/lib/routes'
import { resolveSeo } from '@/lib/seo'

export const revalidate = 3600
// Only the 12 month slugs exist.
export const dynamicParams = false

type Props = { params: Promise<{ month: string }> }

export async function generateStaticParams() {
  return (await getMonthSlugs()).map((month) => ({ month }))
}

function lead(name: string, count: number) {
  return `${plural(count, 'construction event', 'construction events')} start in ${name} 2027.`
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getEventsByMonth((await params).month)
  if (!data) return {}
  return resolveSeo(null, {
    title: `Construction events in ${data.month.name} 2027`,
    description: lead(data.month.name, data.events.length),
    path: routes.month(data.month.slug),
  })
}

/** Month landing (live site `renderMonth`). Months with no events show the empty state. */
export default async function MonthPage({ params }: Props) {
  const data = await getEventsByMonth((await params).month)
  if (!data) notFound()
  const { month, events } = data
  const [months, sponsor] = await Promise.all([getMonthCounts(), getSponsor('listing')])
  return (
    <ListingPage
      crumb="Months"
      path={routes.month(month.slug)}
      title={`Construction events in ${month.name} 2027`}
      lead={lead(month.name, events.length)}
      related={months
        .filter((m) => m.index !== month.index)
        .map((m) => ({ href: routes.month(m.slug), label: m.name }))}
    >
      <MonthGroupedList events={events} sponsor={sponsor} empty="No events listed here yet." />
    </ListingPage>
  )
}
