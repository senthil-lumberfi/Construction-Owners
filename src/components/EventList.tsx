/**
 * Month-grouped list, or a ranked list for ranked guides (reference
 * `monthGrouped`). Shared component.
 */
import type { ReactNode } from 'react'

import { EmptyState } from '@/components/EmptyState'
import { EventRow } from '@/components/EventRow'
import { MONTHS } from '@/data/options'
import { groupByMonth } from '@/lib/filters'
import type { Event } from '@/lib/types'

export function EventList({
  events,
  ranked = false,
  empty = 'No events match. Try clearing a filter.',
}: {
  events: Event[]
  ranked?: boolean
  empty?: ReactNode
}) {
  if (!events.length) return <EmptyState>{empty}</EmptyState>

  if (ranked) {
    return (
      <div className="ranked" style={{ marginTop: 20 }}>
        {events.map((e, i) => (
          <EventRow key={e.id} event={e} rank={i + 1} />
        ))}
      </div>
    )
  }

  return (
    <>
      {groupByMonth(events).map(({ month, events: list }) => (
        <div className="mgrp" key={month}>
          <h2>{MONTHS[month]}</h2>
          {list.map((e) => (
            <EventRow key={e.id} event={e} />
          ))}
        </div>
      ))}
    </>
  )
}
