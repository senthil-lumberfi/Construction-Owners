import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { MonthGroupedList } from '@/components/EventList'
import { BannerSlot } from '@/components/BannerSlot'
import { ListingPage } from '@/components/ListingPage'
import { getEventsByMonth, getMonthSlugs } from '@/lib/data'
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

/** Month landing (design `renderMonth`). Months with no events show the empty state. */
export default async function MonthPage({ params }: Props) {
  const data = await getEventsByMonth((await params).month)
  if (!data) notFound()
  const { month, events } = data
  const banners = { page: 'month' } as const
  return (
    <ListingPage
      banners={banners}
      crumb="Months"
      path={routes.month(month.slug)}
      title={`Construction events in ${month.name} 2027`}
      intro={lead(month.name, events.length)}
    >
      <MonthGroupedList events={events} mid={<BannerSlot {...banners} position="mid-page" />} />
    </ListingPage>
  )
}
