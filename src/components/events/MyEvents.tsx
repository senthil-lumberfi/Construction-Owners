'use client'

/**
 * My events (live site `renderMine`): the visitor's list as a table, plus the
 * spec's "Add to my calendar (.ics)" button above it. Phase 1 reads the list
 * from localStorage, so it renders after hydration.
 */
import Link from 'next/link'

import { saveFile, useGuideDownload } from '@/components/event/useDownloads'
import { useToast, useVisitor } from '@/components/VisitorProvider'
import { range } from '@/lib/dates'
import { place } from '@/lib/format'
import { buildIcs, ICS_FILENAME } from '@/lib/ics'
import { routes } from '@/lib/routes'
import type { Event, Sponsor } from '@/lib/types'

export function MyEvents({
  events,
  sponsor,
  top10Href,
}: {
  /** All published events, by date. */
  events: Event[]
  sponsor: Sponsor | null
  top10Href: string | null
}) {
  const { ready, going, unmarkGoing } = useVisitor()
  const toast = useToast()
  const downloadGuide = useGuideDownload(sponsor)

  if (!ready) return null
  const mine = events.filter((e) => going.includes(e.id))
  const related = (e: Event) =>
    events.filter((x) => x.segment.id === e.segment.id && x.id !== e.id).slice(0, 4)

  function addToCalendar() {
    const ok = saveFile(ICS_FILENAME, buildIcs(mine, window.location.origin), 'text/calendar')
    toast(ok ? 'Calendar file downloaded.' : 'Downloads aren’t available here.')
  }

  return (
    <>
      <p className="lead">
        {mine.length
          ? `You’re going to ${mine.length} ${mine.length === 1 ? 'event' : 'events'}. Download a guide for each before you book travel.`
          : 'You haven’t marked any events yet.'}
      </p>
      {mine.length ? (
        <>
          {/* Phase 1 only: the list lives in this browser until Phase 2 saves it server-side. */}
          <p className="notice">Your list is saved on this device only.</p>
          <div style={{ marginTop: 20 }}>
            <button type="button" className="btn ghost" onClick={addToCalendar}>
              Add to my calendar (.ics)
            </button>
          </div>
          <div className="tbl-scroll">
            <table>
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Dates</th>
                  <th>Where</th>
                  <th className="num">Going</th>
                  <th>
                    <span className="sr">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {mine.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <Link href={routes.event(e.slug)}>{e.name}</Link>
                    </td>
                    <td>{range(e)}</td>
                    <td>{place(e)}</td>
                    {/* Phase 1: server count is zero, so this is the visitor alone. */}
                    <td className="num">1</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        className="linkbtn"
                        onClick={() => downloadGuide(e, related(e))}
                      >
                        Guide
                      </button>{' '}
                      &nbsp;{' '}
                      <button
                        type="button"
                        className="linkbtn"
                        onClick={() => {
                          unmarkGoing(e.id)
                          toast(`Removed ${e.name} from your events.`)
                        }}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="empty">
          Start with the{' '}
          {top10Href ? <Link href={top10Href}>top 10 must-attend events</Link> : 'top 10'} or{' '}
          <Link href={routes.events()}>browse them all</Link>, and select “I’m going” on the ones you
          plan to attend.
        </div>
      )}
    </>
  )
}
