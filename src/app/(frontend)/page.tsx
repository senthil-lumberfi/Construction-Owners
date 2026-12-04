import { FeaturedEvents } from '@/components/home/FeaturedEvents'
import { Hero } from '@/components/home/Hero'
import {
  MonthsSection,
  SegmentsSection,
  StatesSection,
  Top10,
  UpcomingSection,
} from '@/components/home/HomeSections'
import { BannerSlot } from '@/components/BannerSlot'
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

/** Home / Explore (design `renderHome`), sections in the design's order. */
export default async function HomePage() {
  const home = await getHomeData()
  const c = home.copy.sections
  return (
    <>
      <Hero
        eventCount={home.eventCount}
        hero={home.hero}
        quickLinks={home.quickLinks}
        copy={home.copy.hero}
      />
      <BannerSlot page="home" position="below-hero" wrap />
      <FeaturedEvents events={home.featured} copy={home.copy.featured} />
      <div className="wrap">
        <Top10 guide={home.top10} title={c.top10Title} sub={c.top10Subtitle} />
        <SegmentsSection
          segments={home.segments}
          title={c.segmentsTitle}
          sub={c.segmentsSubtitle}
        />
        <UpcomingSection events={home.upcoming} title={c.upcomingTitle} sub={c.upcomingSubtitle} />
        <BannerSlot page="home" position="mid-page" />
        <StatesSection regions={home.regions} title={c.statesTitle} sub={c.statesSubtitle} />
        <MonthsSection months={home.months} title={c.monthsTitle} />
        <BannerSlot page="home" position="above-footer" />
      </div>
    </>
  )
}
