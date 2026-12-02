'use client'

/**
 * My events (live site `renderMine`): the visitor's list as a table, plus the
 * spec's "Add to my calendar (.ics)" button above it. The list is the visitor's
 * RSVPs (cookie + database), filled in after hydration from /api/visitor.
 */
import Link from 'next/link'

import { useGuideDownload } from '@/components/event/useDownloads'
import { useToast, useVisitor } from '@/components/VisitorProvider'
import { range } from '@/lib/dates'
import { place } from '@/lib/format'
import { ICS_FILENAME } from '@/lib/ics'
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
  const { ready, going, unmarkGoing, goingCount } = useVisitor()
  const toast = useToast()
  const downloadGuide = useGuideDownload(sponsor)

  if (!ready) return null
  const mine = events.filter((e) => going.includes(e.id))
  const related = (e: Event) =>
    events.filter((x) => x.segment.id === e.segment.id && x.id !== e.id).slice(0, 4)

  return (
    <>
      <p className="lead">
        {mine.length
          ? `You’re going to ${mine.length} ${mine.length === 1 ? 'event' : 'events'}. Download a guide for each before you book travel.`
          : 'You haven’t marked any events yet.'}
      </p>
      {mine.length ? (
        <>
          <div style={{ marginTop: 20 }}>
            <a
              className="btn ghost"
              href="/api/my-events/ics"
              download={ICS_FILENAME}
              onClick={() => toast('Calendar file downloaded.')}
            >
              Add to my calendar (.ics)
            </a>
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
                    <td className="num">{goingCount(e.id)}</td>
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
                          toast(`Removed ${e.name} from your events.`)
                          void unmarkGoing(e.id)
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
          <Link href={routes.events()}>browse them all</Link>, and select “I’m going” on the ones
          you plan to attend.
        </div>
      )}
    </>
  )
}
