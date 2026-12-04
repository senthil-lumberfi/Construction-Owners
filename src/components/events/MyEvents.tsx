'use client'

/**
 * My events (design `renderMine`): "{N} events on your list, {first name}", the
 * "Add to my calendar (.ics)" button and the RSVPs grouped by month. The list is
 * every RSVP made with any email on this device (cookie + database), filled in
 * after hydration. With more than one email: an email tag on each row (masked,
 * n***@gmail.com) and a filter. "Forget this device" clears the cookie only.
 */
import Link from 'next/link'
import { useState, type ReactNode } from 'react'

import { EventRow } from '@/components/EventRow'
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
  const { ready, goingBy, emails, me, forgetDevice } = useVisitor()
  const toast = useToast()
  const [only, setOnly] = useState('all')

  // Emails that have at least one RSVP, in the device's order (most recent first).
  const used = ready
    ? emails.filter((m) => Object.values(goingBy).some((v) => v.includes(m.id)))
    : []
  const several = used.length > 1
  const filter = several && used.some((m) => m.id === only) ? only : 'all'
  const emailsFor = (eventId: string) =>
    (goingBy[eventId] ?? []).filter((id) => filter === 'all' || id === filter)
  const mine = ready ? events.filter((e) => emailsFor(e.id).length > 0) : []
  const masked = (id: string) => used.find((m) => m.id === id)?.masked ?? null
  const first = me?.fullName.trim().split(/\s+/)[0]

  const forget = (
    <button type="button" className="linkbtn" onClick={() => void forgetDevice()}>
      Forget this device
    </button>
  )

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
        {emails.length ? <p className="mine-forget">{forget}</p> : null}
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
            <div className="mine-actions">
              <a
                className="btn sec"
                id="ics"
                href="/api/my-events/ics"
                download={ICS_FILENAME}
                onClick={() => toast('Calendar file downloading')}
              >
                Add to my calendar (.ics)
              </a>
              {forget}
            </div>
            {several ? (
              <div className="mail-filter" role="group" aria-label="Show events for">
                {[{ id: 'all', masked: 'All emails' }, ...used].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className="chip"
                    aria-pressed={filter === m.id}
                    onClick={() => setOnly(m.id)}
                  >
                    {m.masked}
                  </button>
                ))}
              </div>
            ) : null}
          </>
        ) : null}
      </div>
      {top}
      {ready ? (
        <MonthGroupedList
          events={mine}
          mid={mid}
          renderRow={(e) =>
            emailsFor(e.id).map((id) => (
              <EventRow key={id} event={e} visitorId={id} emailTag={several ? masked(id) : null} />
            ))
          }
        />
      ) : null}
    </>
  )
}
