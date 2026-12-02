import { Hero } from '@/components/home/Hero'
import {
  MonthsSection,
  SegmentsSection,
  StatesSection,
  Top10,
  UpcomingSection,
} from '@/components/home/HomeSections'
import { SponsoredAd } from '@/components/SponsoredAd'
import { getHomeData, getPageSeo, getSiteSettings } from '@/lib/data'
import type { Metadata } from 'next'
import { routes } from '@/lib/routes'
import { resolveSeo } from '@/lib/seo'

export async function generateMetadata(): Promise<Metadata> {
  const [page, site] = await Promise.all([getPageSeo('/'), getSiteSettings()])
  return resolveSeo(page?.seo, {
    title: page?.title ?? site.defaultTitle,
    description: site.defaultDescription,
    path: routes.home(),
    absoluteTitle: true,
  })
}

// ISR. Hourly so "Coming up next" rolls over with the date; content edits
// revalidate on save from Phase 2.
export const revalidate = 3600

/** Home / Explore (live site `renderHome`), sections in live order. */
export default async function HomePage() {
  const home = await getHomeData()
  return (
    <div className="wrap">
      <Hero eventCount={home.eventCount} hero={home.hero} quickLinks={home.quickLinks} />
      <Top10 guide={home.top10} />
      <SegmentsSection segments={home.segments} />
      <UpcomingSection events={home.upcoming} />
      <SponsoredAd sponsor={home.sponsor} />
      <StatesSection regions={home.regions} />
      <MonthsSection months={home.months} />
    </div>
  )
}
