/**
 * Design `monthGrouped`: events grouped by start month, or a numbered list for
 * ranked guides. Shared component.
 */
import { Fragment, type ReactNode } from 'react'

import { EventRow } from '@/components/EventRow'
import { MONTHS } from '@/data/options'
import { groupByMonth } from '@/lib/filters'
import type { Event, GuideItem } from '@/lib/types'

export const NO_MATCH = 'No events match. Try clearing a filter.'

/** The mid-page banner goes after the second month (after the first in a two-month list). */
const MID_AFTER = 2

export function MonthGroupedList({
  events,
  empty = NO_MATCH,
  mid,
  renderRow,
}: {
  events: Event[]
  empty?: string
  /** Mid-page banner spot (renders nothing when no banner fits). */
  mid?: ReactNode
  /** Custom rows for an event (My events: one row per email going). */
  renderRow?: (event: Event) => ReactNode
}) {
  if (!events.length)
    return (
      <>
        <div className="empty">{empty}</div>
        {mid}
      </>
    )
  const groups = groupByMonth(events)
  // Between two months whenever there are two or more, so it never sits right on top
  // of the above-footer spot.
  const midAt = groups.length > 1 ? Math.min(MID_AFTER, groups.length - 1) : 1
  return (
    <>
      {groups.map(({ month, events: list }, i) => (
        <Fragment key={month}>
          <div className="mgrp">
            <h2>{MONTHS[month]}</h2>
            {list.map((e) =>
              renderRow ? (
                <Fragment key={e.id}>{renderRow(e)}</Fragment>
              ) : (
                <EventRow key={e.id} event={e} />
              ),
            )}
          </div>
          {i === midAt - 1 ? mid : null}
        </Fragment>
      ))}
    </>
  )
}

/** Ranked guide list: rank number plus the "why" blurb (or the audience). */
export function RankedList({ items, mid }: { items: GuideItem[]; mid?: ReactNode }) {
  if (!items.length)
    return (
      <>
        <div className="empty">{NO_MATCH}</div>
        {mid}
      </>
    )
  // Mid-page banner halfway down the ranking.
  const half = Math.ceil(items.length / 2)
  const rows = (from: number, to: number) =>
    items
      .slice(from, to)
      .map(({ event, why }, i) => (
        <EventRow key={event.id} event={event} rank={from + i + 1} why={why} />
      ))
  return (
    <>
      <div className="ranked" style={{ marginTop: 20 }}>
        {rows(0, half)}
      </div>
      {mid}
      {half < items.length ? (
        <div className="ranked" style={{ marginTop: 20 }}>
          {rows(half, items.length)}
        </div>
      ) : null}
    </>
  )
}
