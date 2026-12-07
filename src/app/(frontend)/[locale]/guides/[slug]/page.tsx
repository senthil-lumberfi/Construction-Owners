import type { Metadata } from 'next'

import { MonthGroupedList, RankedList } from '@/components/EventList'
import { ListingPage } from '@/components/ListingPage'
import { getBreadcrumbs } from '@/lib/breadcrumbs'
import { getGuide, getGuideSlugs, getSiteSettings } from '@/lib/data'
import { isLocale } from '@/lib/locales'
import { routesFor } from '@/lib/routes'
import { slugParams } from '@/lib/static-params'
import { redirectOrNotFound } from '@/lib/redirects'
import { resolveSeo } from '@/lib/seo'
import { pageKey } from '@/lib/indexable'
import { JsonLd, itemListJsonLd } from '@/components/JsonLd'
import { siteLocale } from '@/lib/site-locale'
import { siteUrl } from '@/lib/site-url'

export const revalidate = 3600
// Guides created in Payload render on first request, without a redeploy.
export const dynamicParams = true

type Props = { params: Promise<{ locale: string; slug: string }> }

export async function generateStaticParams({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) return []
  return slugParams(await getGuideSlugs(params.locale))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await siteLocale(params)
  const guide = await getGuide(locale, (await params).slug)
  if (!guide) return {}
  return resolveSeo(guide.seo, {
    locale,
    title: guide.title,
    description: guide.intro,
    path: routesFor(locale).guide(guide.slug),
    key: pageKey.doc('guides', guide.id),
  })
}

/**
 * Guide (design `renderGuide`). Ranked guides show rank numbers and each event's
 * "why" line; the others list their events by date, grouped by month.
 */
export default async function GuidePage({ params }: Props) {
  const locale = await siteLocale(params)
  const { slug } = await params
  const routes = routesFor(locale)
  const guide = await getGuide(locale, slug)
  if (!guide) return redirectOrNotFound(routes.guide(slug), locale)
  const site = await getSiteSettings(locale)
  return (
    <ListingPage
      locale={locale}
      crumbs={getBreadcrumbs('guide', guide, locale)}
      title={guide.title}
      intro={guide.intro}
      showIntro={site.showOn.guideIntro}
    >
      <JsonLd
        data={itemListJsonLd(guide.title, routes.guide(guide.slug), guide.items, siteUrl(), locale)}
      />
      {guide.ranked ? (
        <RankedList items={guide.items} />
      ) : (
        <MonthGroupedList
          events={guide.items
            .map((i) => i.event)
            .sort((a, b) => a.startDate.localeCompare(b.startDate))}
        />
      )}
    </ListingPage>
  )
}
