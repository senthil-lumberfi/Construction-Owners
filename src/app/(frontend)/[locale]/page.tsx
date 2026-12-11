import { FeaturedEvents } from '@/components/home/FeaturedEvents'
import { Hero } from '@/components/home/Hero'
import {
  MonthsSection,
  SegmentsSection,
  StatesSection,
  Top10,
  UpcomingSection,
} from '@/components/home/HomeSections'
import { HomepageBannerSpot } from '@/components/banners/HomepageBannerSpot'
import { RunEventBlock } from '@/components/home/RunEventBlock'
import { getHomeData, getPageSeo, getSiteSettings } from '@/lib/data'
import type { Metadata } from 'next'
import { routesFor } from '@/lib/routes'
import { resolveSeo } from '@/lib/seo'
import { pageKey } from '@/lib/indexable'
import { sitePathFor } from '@/lib/locale-pages'
import { siteLocale } from '@/lib/site-locale'

export async function generateMetadata({ params }: PageProps<'/[locale]'>): Promise<Metadata> {
  const locale = await siteLocale(params)
  const [page, site] = await Promise.all([getPageSeo(locale, '/'), getSiteSettings(locale)])
  return resolveSeo(page?.seo, {
    locale,
    title: page?.title ?? site.defaultTitle,
    description: site.defaultDescription,
    path: routesFor(locale).home(),
    key: pageKey.home,
    absoluteTitle: true,
  })
}

// ISR. Hourly so "Coming up next" rolls over with the date; content edits
// revalidate on save from Phase 2.
export const revalidate = 3600

/**
 * Home / Explore (design `renderHome`), sections in the design's order. Each section
 * can be switched off per country ("Show on" in Homepage settings).
 */
export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const locale = await siteLocale(params)
  const home = await getHomeData(locale)
  const c = home.copy.sections
  const show = home.showOn
  // Canada inherits the US quick links: each follows its item to this site, or is
  // left out when the item isn't on this site.
  const quickLinks = (
    await Promise.all(
      home.quickLinks.map(async (q) => {
        const path = await sitePathFor(q.path, locale)
        return path ? { ...q, path } : null
      }),
    )
  ).filter((q) => q !== null)
  return (
    <>
      <Hero
        eventCount={home.eventCount}
        hero={home.hero}
        quickLinks={quickLinks}
        copy={home.copy.hero}
      />
      {show.featured && <FeaturedEvents events={home.featured} copy={home.copy.featured} />}
      <div className="wrap">
        {/* Right after Featured events (or where it would be); off until switched on per country. */}
        <RunEventBlock block={home.runEvent} />
        {show.top10 && <Top10 guide={home.top10} title={c.top10Title} sub={c.top10Subtitle} />}
        {show.segments && (
          <SegmentsSection
            segments={home.segments}
            title={c.segmentsTitle}
            sub={c.segmentsSubtitle}
          />
        )}
        {show.upcoming && (
          <UpcomingSection
            events={home.upcoming}
            title={c.upcomingTitle}
            sub={c.upcomingSubtitle}
          />
        )}
        {show.banner && <HomepageBannerSpot locale={locale} />}
        {show.states && (
          <StatesSection regions={home.regions} title={c.statesTitle} sub={c.statesSubtitle} />
        )}
        {show.months && <MonthsSection months={home.months} title={c.monthsTitle} />}
      </div>
    </>
  )
}
