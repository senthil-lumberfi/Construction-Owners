import { EventList } from '@/components/EventList'
import { MonthLink, SegmentCard, StateLink } from '@/components/ExploreLinks'
import { Poster } from '@/components/Poster'
import { SponsoredAd } from '@/components/SponsoredAd'
import { getEvents, getHomeData } from '@/lib/data'

/**
 * Temporary component preview (Phase 1 step 3, piece 2).
 * Replaced by the real home page in piece 3.
 */
export default async function HomePage() {
  const [home, events] = await Promise.all([getHomeData(), getEvents()])
  const wc = home.hero!.event
  const src = home.partnerEvents[0]
  return (
    <div className="wrap" style={{ paddingTop: 32 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '360px 232px 92px', gap: 24 }}>
        <Poster event={wc} badge="Most anticipated" className="aspect-square" />
        <Poster event={src} variant="tile" badge="mp" className="aspect-square" />
        <Poster event={events[1]} variant="mini" className="size-[92px]" />
      </div>
      <div className="seg-grid" style={{ marginTop: 24 }}>
        {home.segments.slice(0, 3).map((s) => (
          <SegmentCard key={s.item.id} segment={s.item} count={s.count} />
        ))}
      </div>
      <div className="st-grid" style={{ marginTop: 24 }}>
        {home.regions.slice(0, 6).map((r) => (
          <StateLink key={r.item.id} region={r.item} count={r.count} />
        ))}
      </div>
      <div className="months" style={{ marginTop: 24 }}>
        {home.months.map((m) => (
          <MonthLink key={m.index} month={m} />
        ))}
      </div>
      <EventList events={events.slice(0, 4)} />
      <EventList events={events.slice(3, 5)} ranked />
      <SponsoredAd sponsor={home.sponsor} />
    </div>
  )
}
