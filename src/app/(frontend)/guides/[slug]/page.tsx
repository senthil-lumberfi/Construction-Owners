import type { Metadata } from 'next'

import { RankedList } from '@/components/EventList'
import { ListingPage } from '@/components/ListingPage'
import { SponsoredAd } from '@/components/SponsoredAd'
import { getGuide, getGuideSlugs, getGuides, getSponsor } from '@/lib/data'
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

/** Guide (live site `renderGuide`): numbered list, ad, then the other guides. */
export default async function GuidePage({ params }: Props) {
  const { slug } = await params
  const guide = await getGuide(slug)
  if (!guide) return redirectOrNotFound(routes.guide(slug))
  const [guides, sponsor] = await Promise.all([getGuides(), getSponsor('listing')])
  return (
    <ListingPage
      crumb="Guides"
      path={routes.guide(guide.slug)}
      title={guide.title}
      lead={guide.intro}
      relatedTitle="More guides"
      related={guides
        .filter((g) => g.id !== guide.id)
        .map((g) => ({ href: routes.guide(g.slug), label: g.tag }))}
    >
      <JsonLd
        data={itemListJsonLd(guide.title, routes.guide(guide.slug), guide.items, siteUrl())}
      />
      <RankedList items={guide.items} />
      <SponsoredAd sponsor={sponsor} />
    </ListingPage>
  )
}
