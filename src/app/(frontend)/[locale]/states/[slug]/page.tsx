import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

import { MonthGroupedList } from '@/components/EventList'
import { ListingPage } from '@/components/ListingPage'
import { getBreadcrumbs } from '@/lib/breadcrumbs'
import { getEventsByRegion, getRegionSlugs, getSiteSettings } from '@/lib/data'
import { isLocale } from '@/lib/locales'
import { routesFor } from '@/lib/routes'
import { slugParams } from '@/lib/static-params'
import { redirectOrNotFound } from '@/lib/redirects'
import { resolveSeo } from '@/lib/seo'
import { pageKey } from '@/lib/indexable'
import { siteLocale } from '@/lib/site-locale'
import { joinParts } from '@/lib/hasContent'
import type { City, Event, Region } from '@/lib/types'

export const revalidate = 3600
// States/provinces with no events 404, but one that gets its first event renders
// on request (no redeploy needed). On the Canada site this is /ca/provinces/[slug].
export const dynamicParams = true

type Props = { params: Promise<{ locale: string; slug: string }> }
type Listing = Awaited<ReturnType<typeof getTranslations<'listing'>>>

export async function generateStaticParams({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) return []
  return slugParams(await getRegionSlugs(params.locale))
}

function lead(t: Listing, data: { region: Region; events: Event[]; cities: City[] }) {
  const cities = joinParts(data.cities.map((c) => c.name))
  const values = { count: data.events.length, place: data.region.name, cities }
  return cities ? t('stateLeadCities', values) : t('stateLead', values)
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await siteLocale(params)
  const data = await getEventsByRegion(locale, (await params).slug)
  if (!data) return {}
  const t = await getTranslations({ locale, namespace: 'listing' })
  return resolveSeo(data.region.seo, {
    locale,
    title: t('stateTitle', { place: data.region.name }),
    description: lead(t, data),
    path: routesFor(locale).region(data.region.slug),
    key: pageKey.doc('regions', data.region.id),
  })
}

/**
 * State / province landing (design `renderState`). One that isn't listed on this
 * site 404s; the 404 links to the other site when it's listed there.
 */
export default async function StatePage({ params }: Props) {
  const locale = await siteLocale(params)
  const { slug } = await params
  const data = await getEventsByRegion(locale, slug)
  if (!data) return redirectOrNotFound(routesFor(locale).region(slug), locale)
  const [t, site] = await Promise.all([
    getTranslations({ locale, namespace: 'listing' }),
    getSiteSettings(locale),
  ])
  return (
    <ListingPage
      locale={locale}
      crumbs={getBreadcrumbs('state', data.region, locale)}
      title={t('stateTitle', { place: data.region.name })}
      intro={lead(t, data)}
      showIntro={site.showOn.stateIntro}
    >
      <MonthGroupedList events={data.events} />
    </ListingPage>
  )
}
