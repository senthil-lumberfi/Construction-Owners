/** Home sections below the hero (live site `renderHome`). */
import Link from 'next/link'
import type { ReactNode } from 'react'

import { MonthLink, SegmentTile, StateLink } from '@/components/ExploreLinks'
import { GoingShort } from '@/components/GoingButton'
import { Poster } from '@/components/Poster'
import { shortRange } from '@/lib/dates'
import { place } from '@/lib/format'
import { routes } from '@/lib/routes'
import type { Event, Guide, MonthCount, Region, Segment, WithCount } from '@/lib/types'

function Section({
  id,
  title,
  sub,
  link,
  children,
}: {
  id: string
  title: string
  sub?: string
  link?: { href: string; label: string }
  children: ReactNode
}) {
  return (
    <section className="sec" aria-labelledby={id}>
      <div className="sec-h">
        <div>
          <h2 id={id}>{title}</h2>
          {sub ? <p>{sub}</p> : null}
        </div>
        {link ? <Link href={link.href}>{link.label}</Link> : null}
      </div>
      {children}
    </section>
  )
}

export function Top10({ guide }: { guide: Guide | null }) {
  if (!guide || !guide.items.length) return null
  return (
    <Section
      id="h-top"
      title="Top 10 must-attend events of 2027"
      sub="Where you’ll find the most construction owners and senior leaders."
      link={{ href: routes.guide(guide.slug), label: 'See the full list' }}
    >
      <div className="rail">
        {guide.items.slice(0, 10).map(({ event: e }, i) => (
          <Link key={e.id} className="tcard" href={routes.event(e.slug)}>
            <Poster event={e} rank={i + 1} />
            <div className="tm">
              <b>{e.name}</b>
              <span>
                {shortRange(e)}, {e.city.name}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </Section>
  )
}

export function SegmentsSection({ segments }: { segments: WithCount<Segment>[] }) {
  return (
    <Section
      id="h-seg"
      title="Explore by segment"
      sub="Find the events built for your trade."
      link={{ href: routes.events(), label: 'Browse all events' }}
    >
      <div className="segs">
        {segments.map((s) => (
          <SegmentTile key={s.item.id} segment={s.item} count={s.count} />
        ))}
      </div>
    </Section>
  )
}

export function UpcomingSection({ events }: { events: Event[] }) {
  if (!events.length) return null
  return (
    <Section
      id="h-up"
      title="Coming up next"
      sub="The first events on the 2027 calendar."
      link={{ href: routes.events(), label: 'See all' }}
    >
      <div className="upnext">
        {events.map((e) => (
          <Link key={e.id} className="urow" href={routes.event(e.slug)}>
            <Poster event={e} city={false} />
            <div>
              <b>{e.name}</b>
              <span>
                {shortRange(e)}, {place(e)}
              </span>
              <GoingShort eventId={e.id} />
            </div>
          </Link>
        ))}
      </div>
    </Section>
  )
}

export function StatesSection({ regions }: { regions: WithCount<Region>[] }) {
  if (!regions.length) return null
  return (
    <Section
      id="h-st"
      title="Explore by state and province"
      sub="Plan around the places you can reach."
    >
      <div className="states">
        {regions.map((r) => (
          <StateLink key={r.item.id} region={r.item} count={r.count} />
        ))}
      </div>
    </Section>
  )
}

export function MonthsSection({ months }: { months: MonthCount[] }) {
  if (!months.length) return null
  return (
    <Section
      id="h-mo"
      title="Explore by month"
      link={{ href: routes.calendar(), label: 'Open the calendar' }}
    >
      <div className="months">
        {months.map((m) => (
          <MonthLink key={m.index} month={m} />
        ))}
      </div>
    </Section>
  )
}
