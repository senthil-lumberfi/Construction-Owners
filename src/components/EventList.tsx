/**
 * Month-grouped list (live site `monthGrouped`) and the numbered guide list
 * (live site `ol.ranked`). Shared components.
 */
import Link from 'next/link'
import { Fragment, type ReactNode } from 'react'

import { EmptyState } from '@/components/EmptyState'
import { EventRow } from '@/components/EventRow'
import { GoingButton } from '@/components/GoingButton'
import { Poster } from '@/components/Poster'
import { SponsoredAd } from '@/components/SponsoredAd'
import { MONTHS } from '@/data/options'
import { shortRange } from '@/lib/dates'
import { groupByMonth } from '@/lib/filters'
import { place } from '@/lib/format'
import { routes } from '@/lib/routes'
import type { Event, GuideItem, Sponsor } from '@/lib/types'

/**
 * Events grouped by start month. When a sponsor is given, the ad goes after the
 * second month group, or after the list when there are fewer than two groups.
 */
export function MonthGroupedList({
  events,
  sponsor = null,
  empty,
}: {
  events: Event[]
  sponsor?: Sponsor | null
  empty: ReactNode
}) {
  if (!events.length) return <EmptyState>{empty}</EmptyState>
  const groups = groupByMonth(events)
  return (
    <>
      {groups.map(({ month, events: list }, i) => (
        <Fragment key={month}>
          <div className="month">
            <h3>{MONTHS[month]}</h3>
            {list.map((e) => (
              <EventRow key={e.id} event={e} />
            ))}
          </div>
          {i === 1 ? <SponsoredAd sponsor={sponsor} /> : null}
        </Fragment>
      ))}
      {groups.length < 2 ? <SponsoredAd sponsor={sponsor} /> : null}
    </>
  )
}

/** Numbered guide list (live `ol.ranked`); the note is the "why" blurb, else the audience. */
export function RankedList({ items }: { items: GuideItem[] }) {
  return (
    <ol className="ranked">
      {items.map(({ event: e, why }, i) => {
        const href = routes.event(e.slug)
        return (
          <li key={e.id}>
            <span className="n">{i + 1}</span>
            <Link className="poster-link" href={href} tabIndex={-1}>
              <Poster event={e} city={false} />
            </Link>
            <div>
              <b>
                <Link href={href}>{e.name}</Link>
              </b>
              <p>
                {shortRange(e)}, {place(e)}. {why || `${e.audience}.`}
              </p>
            </div>
            <div className="act">
              <GoingButton eventId={e.id} eventName={e.name} />
            </div>
          </li>
        )
      })}
    </ol>
  )
}
