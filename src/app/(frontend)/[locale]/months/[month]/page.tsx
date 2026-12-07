import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'

import { MonthGroupedList } from '@/components/EventList'
import { ListingPage } from '@/components/ListingPage'
import { getBreadcrumbs } from '@/lib/breadcrumbs'
import { getEventsByMonth, getMonthSlugs, getSiteSettings } from '@/lib/data'
import { monthLong } from '@/lib/dates'
import { langOf } from '@/lib/locales'
import { routesFor } from '@/lib/routes'
import { resolveSeo } from '@/lib/seo'
import { pageKey } from '@/lib/indexable'
import { siteLocale } from '@/lib/site-locale'

export const revalidate = 3600
// Only the 12 month slugs exist.
export const dynamicParams = false

type Props = { params: Promise<{ locale: string; month: string }> }

export async function generateStaticParams() {
  return (await getMonthSlugs()).map((month) => ({ month }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await siteLocale(params)
  const data = await getEventsByMonth(locale, (await params).month)
  if (!data) return {}
  const t = await getTranslations({ locale, namespace: 'listing' })
  const month = monthLong(data.month.index, langOf(locale))
  return resolveSeo(null, {
    locale,
    title: t('monthTitle', { month }),
    description: t('monthLead', { count: data.events.length, month }),
    path: routesFor(locale).month(data.month.slug),
    key: pageKey.month(data.month.slug),
  })
}

/** Month landing (design `renderMonth`). Months with no events show the empty state. */
export default async function MonthPage({ params }: Props) {
  const locale = await siteLocale(params)
  const data = await getEventsByMonth(locale, (await params).month)
  if (!data) notFound()
  const { events } = data
  const [t, site] = await Promise.all([
    getTranslations({ locale, namespace: 'listing' }),
    getSiteSettings(locale),
  ])
  const name = monthLong(data.month.index, langOf(locale))
  return (
    <ListingPage
      locale={locale}
      crumbs={getBreadcrumbs('month', { ...data.month, name, year: 2027 }, locale)}
      title={t('monthTitle', { month: name })}
      intro={t('monthLead', { count: events.length, month: name })}
      showIntro={site.showOn.monthIntro}
    >
      <MonthGroupedList events={events} />
    </ListingPage>
  )
}
