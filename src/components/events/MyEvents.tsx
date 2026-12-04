'use client'

/**
 * My events (design `renderMine`): "{N} events on your list, {first name}", the
 * "Add to my calendar (.ics)" button and the visitor's events grouped by month.
 * The list is the visitor's RSVPs (cookie + database), filled in after hydration.
 */
import Link from 'next/link'
import type { ReactNode } from 'react'

import { MonthGroupedList } from '@/components/EventList'
import { useToast, useVisitor } from '@/components/VisitorProvider'
import { ICS_FILENAME } from '@/lib/ics'
import { routes } from '@/lib/routes'
import type { Event } from '@/lib/types'

export function MyEvents({
  events,
  top10Href,
  top,
  mid,
}: {
  /** All published events, by date. */
  events: Event[]
  top10Href: string | null
  /** Banner spots: under the heading, and inside the list. */
  top?: ReactNode
  mid?: ReactNode
}) {
  const { ready, going, me } = useVisitor()
  const toast = useToast()
  const mine = ready ? events.filter((e) => going.includes(e.id)) : []
  const first = me?.fullName.trim().split(/\s+/)[0]

  if (ready && !mine.length) {
    return (
      <>
        <div className="page-h">
          <h1 className="display">My 2027 events</h1>
          <p>You haven’t marked any events yet.</p>
        </div>
        {top}
        <div className="empty">
          Start with the{' '}
          {top10Href ? <Link href={top10Href}>top 10 must-attend events</Link> : 'top 10'} or{' '}
          <Link href={routes.events()}>browse them all</Link>, and select “I’m going” on the ones
          you plan to attend.
        </div>
        {mid}
      </>
    )
  }

  return (
    <>
      <div className="page-h">
        <h1 className="display">My 2027 events</h1>
        {ready ? (
          <>
            <p>
              {mine.length} event{mine.length === 1 ? '' : 's'} on your list
              {first ? `, ${first}` : ''}.
            </p>
            <div style={{ marginTop: 16 }}>
              <a
                className="btn sec"
                id="ics"
                href="/api/my-events/ics"
                download={ICS_FILENAME}
                onClick={() => toast('Calendar file downloading')}
              >
                Add to my calendar (.ics)
              </a>
            </div>
          </>
        ) : null}
      </div>
      {top}
      {ready ? <MonthGroupedList events={mine} mid={mid} /> : null}
    </>
  )
}
