/** Remaining home sections (reference `renderHome`). */
import Link from 'next/link'
import type { ReactNode } from 'react'

import { PartnerChip } from '@/components/Chip'
import { MonthLink, SegmentCard, StateLink } from '@/components/ExploreLinks'
import { Poster } from '@/components/Poster'
import { shortRange } from '@/lib/dates'
import { isPartner, place } from '@/lib/format'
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
    <section className="blk" aria-labelledby={id}>
      <div className="sec-h">
        <div>
          <h2 id={id} className="display">
            {title}
          </h2>
          {sub ? <p>{sub}</p> : null}
        </div>
        {link ? (
          <Link className="link" href={link.href}>
            {link.label}
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  )
}

export function Top10({ guide }: { guide: Guide | null }) {
  if (!guide || !guide.events.length) return null
  return (
    <Section
      id="top10-h"
      title="Top 10 must-attend events of 2027"
      sub="Where you’ll find the most construction owners and senior leaders."
      link={{ href: routes.guide(guide.slug), label: 'See the full list' }}
    >
      <div className="scroller">
        {guide.events.slice(0, 10).map((e, i) => (
          <Link key={e.id} href={routes.event(e.slug)}>
            <div className="rank">{i + 1}</div>
            <Poster event={e} variant="tile" badge={isPartner(e) ? 'mp' : null} />
            <h3>{e.name}</h3>
            <p>
              {shortRange(e)}, {e.city.name}
            </p>
          </Link>
        ))}
      </div>
    </Section>
  )
}

export function SegmentsSection({ segments }: { segments: WithCount<Segment>[] }) {
  return (
    <Section
      id="seg-h"
      title="Explore by segment"
      sub="Find the events built for your trade."
      link={{ href: routes.events(), label: 'Browse all events' }}
    >
      <div className="seg-grid">
        {segments.map((s) => (
          <SegmentCard key={s.item.id} segment={s.item} count={s.count} />
        ))}
      </div>
    </Section>
  )
}

export function UpcomingSection({ events }: { events: Event[] }) {
  if (!events.length) return null
  return (
    <Section
      id="up-h"
      title="Coming up next"
      sub="The first events on the 2027 calendar."
      link={{ href: routes.events(), label: 'See all' }}
    >
      <div className="up-grid">
        {events.map((e) => (
          <Link key={e.id} className="up-card" href={routes.event(e.slug)}>
            <Poster event={e} variant="mini" />
            <span>
              <b>{e.name}</b>
              <small>
                {shortRange(e)}, {place(e)}
              </small>
              {isPartner(e) ? (
                <div style={{ marginTop: 6 }}>
                  <PartnerChip />
                </div>
              ) : null}
            </span>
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
      id="st-h"
      title="Explore by state and province"
      sub="Plan around the places you can reach."
    >
      <div className="st-grid">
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
      id="mo-h"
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
