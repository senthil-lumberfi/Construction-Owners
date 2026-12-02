import type { Metadata } from 'next'
import Link from 'next/link'

import { CalendarBar } from '@/components/calendar/CalendarBar'
import { MON } from '@/data/options'
import { layoutRow } from '@/lib/calendar'
import { getCalendarEvents, getPageSeo } from '@/lib/data'
import { range } from '@/lib/dates'
import { isPartner, place } from '@/lib/format'
import { routes } from '@/lib/routes'
import { cn } from '@/lib/utils'
import { resolveSeo } from '@/lib/seo'

// Phase 1: going state comes from localStorage in the browser, so the page is static.
export const revalidate = 3600

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageSeo('/calendar')
  return resolveSeo(page?.seo, {
    title: page?.title ?? '2027 construction events calendar',
    path: routes.calendar(),
  })
}

/** Calendar (live site `renderCalendar` / `renderSched`): one row per segment. */
export default async function CalendarPage() {
  const rows = await getCalendarEvents()
  const hasPartner = rows.some((r) => r.events.some(isPartner))
  return (
    <div className="wrap page">
      <h1>2027 calendar</h1>
      <p className="lead">
        Every event as a bar across the year, by segment. Select a bar to open the event.
      </p>
      <div className="sched-wrap">
        <div className="sched-scroll">
          <div className="sched">
            <div />
            <div className="mh">
              {MON.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </div>
            {rows.map(({ segment, events }) => {
              const { bars, height } = layoutRow(events)
              return [
                <Link
                  key={`${segment.id}-label`}
                  className="rowlabel"
                  href={routes.segment(segment.slug)}
                  style={{ textDecoration: 'none' }}
                >
                  <span className="sw" style={{ background: segment.color }} />
                  {segment.label}
                </Link>,
                <div key={`${segment.id}-track`} className="track" style={{ minHeight: height }}>
                  {bars.map(({ event: e, leftPct, widthPct, top }) => (
                    <CalendarBar
                      key={e.id}
                      eventId={e.id}
                      href={routes.event(e.slug)}
                      className={cn(
                        'bar',
                        !e.datesConfirmed && 'unconfirmed',
                        isPartner(e) && 'partner',
                      )}
                      style={{
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                        top,
                        backgroundColor: segment.color,
                      }}
                      title={`${e.name}, ${range(e)}, ${place(e)}`}
                      label={`${e.name}, ${range(e)}${isPartner(e) ? ', Construction Owners media partner' : ''}`}
                    />
                  ))}
                </div>,
              ]
            })}
          </div>
        </div>
        <div className="legend">
          <span>
            <i />
            Confirmed dates
          </span>
          <span>
            <i className="u" />
            Dates to confirm
          </span>
          <span>
            <i className="g" />
            You’re going
          </span>
          {/* Only when an event is a media partner; otherwise identical to the live legend. */}
          {hasPartner ? (
            <span>
              <i className="p" />
              Construction Owners media partner
            </span>
          ) : null}
        </div>
      </div>
    </div>
  )
}
