import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

import { MonthGroupedList } from '@/components/EventList'
import { ListingPage } from '@/components/ListingPage'
import { getBreadcrumbs } from '@/lib/breadcrumbs'
import { getCitySlugs, getEventsByCity, getSiteSettings } from '@/lib/data'
import { isLocale } from '@/lib/locales'
import { routesFor } from '@/lib/routes'
import { slugParams } from '@/lib/static-params'
import type { City } from '@/lib/types'
import { redirectOrNotFound } from '@/lib/redirects'
import { resolveSeo } from '@/lib/seo'
import { pageKey } from '@/lib/indexable'
import { siteLocale } from '@/lib/site-locale'
import { joinParts } from '@/lib/hasContent'

export const revalidate = 3600
// Cities with no events 404; a city that gets its first event renders on request.
export const dynamicParams = true

type Props = { params: Promise<{ locale: string; slug: string }> }
type Listing = Awaited<ReturnType<typeof getTranslations<'listing'>>>

export async function generateStaticParams({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) return []
  return slugParams(await getCitySlugs(params.locale))
}

function lead(t: Listing, city: City, count: number) {
  const text = t('cityLead', { count, city: city.name, region: city.region.name })
  return joinParts([text, city.tip], ' ')
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await siteLocale(params)
  const data = await getEventsByCity(locale, (await params).slug)
  if (!data) return {}
  const t = await getTranslations({ locale, namespace: 'listing' })
  return resolveSeo(data.city.seo, {
    locale,
    title: t('cityTitle', { city: data.city.name }),
    description: lead(t, data.city, data.events.length),
    path: routesFor(locale).city(data.city.slug),
    key: pageKey.doc('cities', data.city.id),
  })
}

/** City landing (design `renderCity`). The travel tip shows only where one is set. */
export default async function CityPage({ params }: Props) {
  const locale = await siteLocale(params)
  const { slug } = await params
  const data = await getEventsByCity(locale, slug)
  if (!data) return redirectOrNotFound(routesFor(locale).city(slug), locale)
  const { city, events } = data
  const [t, site] = await Promise.all([
    getTranslations({ locale, namespace: 'listing' }),
    getSiteSettings(locale),
  ])
  return (
    <ListingPage
      locale={locale}
      crumbs={getBreadcrumbs('city', city, locale)}
      title={t('cityTitle', { city: city.name })}
      intro={lead(t, city, events.length)}
      showIntro={site.showOn.cityIntro}
    >
      <MonthGroupedList events={events} />
    </ListingPage>
  )
}
