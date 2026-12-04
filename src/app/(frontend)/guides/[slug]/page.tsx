import type { Metadata } from 'next'

import { MonthGroupedList, RankedList } from '@/components/EventList'
import { BannerSlot } from '@/components/BannerSlot'
import { ListingPage } from '@/components/ListingPage'
import { getGuide, getGuideSlugs } from '@/lib/data'
import { routes } from '@/lib/routes'
import { redirectOrNotFound } from '@/lib/redirects'
import { resolveSeo } from '@/lib/seo'
import { JsonLd, itemListJsonLd } from '@/components/JsonLd'
import { siteUrl } from '@/lib/site-url'

export const revalidate = 3600
// Guides created in Payload render on first request, without a redeploy.
export const dynamicParams = true

type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return (await getGuideSlugs()).map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const guide = await getGuide((await params).slug)
  if (!guide) return {}
  return resolveSeo(guide.seo, {
    title: guide.title,
    description: guide.intro,
    path: routes.guide(guide.slug),
  })
}

/**
 * Guide (design `renderGuide`). Ranked guides show rank numbers and each event's
 * "why" line; the others list their events by date, grouped by month.
 */
export default async function GuidePage({ params }: Props) {
  const { slug } = await params
  const guide = await getGuide(slug)
  if (!guide) return redirectOrNotFound(routes.guide(slug))
  const banners = { page: 'guide', context: { guideId: guide.id } } as const
  const mid = <BannerSlot {...banners} position="mid-page" />
  return (
    <ListingPage
      banners={banners}
      crumb="Guides"
      path={routes.guide(guide.slug)}
      title={guide.title}
      intro={guide.intro}
    >
      <JsonLd
        data={itemListJsonLd(guide.title, routes.guide(guide.slug), guide.items, siteUrl())}
      />
      {guide.ranked ? (
        <RankedList items={guide.items} mid={mid} />
      ) : (
        <MonthGroupedList
          events={guide.items
            .map((i) => i.event)
            .sort((a, b) => a.startDate.localeCompare(b.startDate))}
          mid={mid}
        />
      )}
    </ListingPage>
  )
}
