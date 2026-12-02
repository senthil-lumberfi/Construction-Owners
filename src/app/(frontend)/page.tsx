import { FeaturedEvents } from '@/components/home/FeaturedEvents'
import { Hero } from '@/components/home/Hero'
import {
  MonthsSection,
  SegmentsSection,
  StatesSection,
  Top10,
  UpcomingSection,
} from '@/components/home/HomeSections'
import { SponsoredAd } from '@/components/SponsoredAd'
import { getHomeData } from '@/lib/data'

// ISR. Hourly so "Coming up next" rolls over with the date; content edits
// revalidate on save from Phase 2.
export const revalidate = 3600

/** Home / Explore (reference `renderHome`), sections in reference order. */
export default async function HomePage() {
  const home = await getHomeData()
  return (
    <>
      <Hero eventCount={home.eventCount} hero={home.hero} quickLinks={home.quickLinks} />
      <FeaturedEvents events={home.partnerEvents} />
      <div className="wrap">
        <Top10 guide={home.top10} />
        <SegmentsSection segments={home.segments} />
        <UpcomingSection events={home.upcoming} />
        <SponsoredAd sponsor={home.sponsor} />
        <StatesSection regions={home.regions} />
        <MonthsSection months={home.months} />
      </div>
    </>
  )
}
