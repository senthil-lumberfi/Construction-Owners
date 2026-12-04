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

export function MonthGroupedList({
  events,
  empty = NO_MATCH,
  renderRow,
}: {
  events: Event[]
  empty?: string
  /** Custom rows for an event (My events: one row per email going). */
  renderRow?: (event: Event) => ReactNode
}) {
  if (!events.length) return <div className="empty">{empty}</div>
  return (
    <>
      {groupByMonth(events).map(({ month, events: list }) => (
        <div key={month} className="mgrp">
          <h2>{MONTHS[month]}</h2>
          {list.map((e) =>
            renderRow ? (
              <Fragment key={e.id}>{renderRow(e)}</Fragment>
            ) : (
              <EventRow key={e.id} event={e} />
            ),
          )}
        </div>
      ))}
    </>
  )
}

/** Ranked guide list: rank number plus the "why" blurb (or the audience). */
export function RankedList({ items }: { items: GuideItem[] }) {
  if (!items.length) return <div className="empty">{NO_MATCH}</div>
  return (
    <div className="ranked" style={{ marginTop: 20 }}>
      {items.map(({ event, why }, i) => (
        <EventRow key={event.id} event={event} rank={i + 1} why={why} />
      ))}
    </div>
  )
}
