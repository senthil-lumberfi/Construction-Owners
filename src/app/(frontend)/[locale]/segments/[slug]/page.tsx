import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

import { MonthGroupedList } from '@/components/EventList'
import { ListingPage } from '@/components/ListingPage'
import { getBreadcrumbs } from '@/lib/breadcrumbs'
import { getEventsBySegment, getSegmentSlugs, getSiteSettings } from '@/lib/data'
import { isLocale } from '@/lib/locales'
import { routesFor } from '@/lib/routes'
import { slugParams } from '@/lib/static-params'
import { redirectOrNotFound } from '@/lib/redirects'
import { resolveSeo } from '@/lib/seo'
import { pageKey } from '@/lib/indexable'
import { siteLocale } from '@/lib/site-locale'
import { joinParts } from '@/lib/hasContent'

export const revalidate = 3600
// New segments added in Payload render on first request, without a redeploy.
export const dynamicParams = true

type Props = { params: Promise<{ locale: string; slug: string }> }

export async function generateStaticParams({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) return []
  return slugParams(await getSegmentSlugs(params.locale))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await siteLocale(params)
  const data = await getEventsBySegment(locale, (await params).slug)
  if (!data) return {}
  const t = await getTranslations({ locale, namespace: 'listing' })
  return resolveSeo(data.segment.seo, {
    locale,
    title: t('segmentTitle', { segment: data.segment.label }),
    description: data.segment.description,
    path: routesFor(locale).segment(data.segment.slug),
    key: pageKey.doc('segments', data.segment.id),
  })
}

/** Segment landing (design `renderSegment`). Segments with no events show the empty state. */
export default async function SegmentPage({ params }: Props) {
  const locale = await siteLocale(params)
  const { slug } = await params
  const data = await getEventsBySegment(locale, slug)
  if (!data) return redirectOrNotFound(routesFor(locale).segment(slug), locale)
  const { segment, events } = data
  const [t, site] = await Promise.all([
    getTranslations({ locale, namespace: 'listing' }),
    getSiteSettings(locale),
  ])
  return (
    <ListingPage
      locale={locale}
      crumbs={getBreadcrumbs('segment', segment, locale)}
      title={t('segmentTitle', { segment: segment.label })}
      intro={joinParts([segment.description, t('segmentCount', { count: events.length })], ' ')}
      showIntro={site.showOn.segmentIntro}
    >
      <MonthGroupedList events={events} />
    </ListingPage>
  )
}
