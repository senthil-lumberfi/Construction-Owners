import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

import { Breadcrumbs } from '@/components/Breadcrumbs'
import { MyEvents } from '@/components/events/MyEvents'
import { getBreadcrumbs } from '@/lib/breadcrumbs'
import { getEvents, getGuides, getPageSeo } from '@/lib/data'
import { routesFor } from '@/lib/routes'
import type { Event } from '@/lib/types'
import { resolveSeo } from '@/lib/seo'
import { siteLocale } from '@/lib/site-locale'

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/my-events'>): Promise<Metadata> {
  const locale = await siteLocale(params)
  const [page, t] = await Promise.all([
    getPageSeo(locale, '/my-events'),
    getTranslations({ locale, namespace: 'header' }),
  ])
  const meta = await resolveSeo(page?.seo, {
    locale,
    title: page?.title ?? t('myEvents'),
    path: routesFor(locale).myEvents(),
  })
  // Personal list: never indexed (also disallowed in robots.txt).
  return { ...meta, robots: { index: false, follow: true } }
}

/** The rows need summary fields only; leave the hub content out. */
function listFields(e: Event): Event {
  return { ...e, hubBlurb: null, news: [], videos: [], gallery: [], seo: null }
}

/**
 * My events (design `renderMine`). The list comes from the visitor's RSVPs; events
 * not listed on this site are left out.
 */
export default async function MyEventsPage({ params }: PageProps<'/[locale]/my-events'>) {
  const locale = await siteLocale(params)
  const [events, guides] = await Promise.all([getEvents(locale), getGuides(locale)])
  const top10 = guides.find((g) => g.isHomepageTop10)
  return (
    <div className="wrap">
      <MyEvents
        // Personal and not indexed: the trail shows, without structured data.
        crumbs={
          <Breadcrumbs
            crumbs={getBreadcrumbs('myEvents', undefined, locale)}
            structuredData={false}
          />
        }
        events={events.map(listFields)}
        top10Href={top10 ? routesFor(locale).guide(top10.slug) : null}
      />
    </div>
  )
}
