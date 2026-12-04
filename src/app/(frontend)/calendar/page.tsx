import type { Metadata } from 'next'

import { BannerSlot } from '@/components/BannerSlot'
import { CalendarBar, CalendarTip } from '@/components/calendar/CalendarBar'
import { MON } from '@/data/options'
import { layoutRow } from '@/lib/calendar'
import { getCalendarEvents, getPageSeo } from '@/lib/data'
import { shortRange } from '@/lib/dates'
import { isPartner } from '@/lib/format'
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

/** Calendar (design `renderCalendar`): one row per segment, bars across the year. */
export default async function CalendarPage() {
  const rows = await getCalendarEvents()
  return (
    <div className="wrap">
      <div className="page-h" style={{ paddingBottom: 0 }}>
        <h1 className="display">2027 calendar</h1>
        <p>Every event as a bar across the year, by segment. Select a bar to open the event.</p>
      </div>
      <BannerSlot page="calendar" position="below-hero" />
      <div className="cal">
        <div className="cal-in">
          <div className="cal-hd">
            <span />
            <div className="mths">
              {MON.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </div>
          </div>
          {rows.map(({ segment, events }) => {
            const { bars, height } = layoutRow(events)
            return (
              <div key={segment.id} className="cal-row">
                <div className="lab">
                  <i style={{ background: segment.color }} />
                  {segment.label}
                </div>
                <div className="track" style={{ height }}>
                  {bars.map(({ event: e, leftPct, widthPct, top }) => (
                    <CalendarBar
                      key={e.id}
                      eventId={e.id}
                      href={routes.event(e.slug)}
                      className={cn('bar', !e.datesConfirmed && 'v', isPartner(e) && 'mp')}
                      style={{
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                        top,
                        background: segment.color,
                      }}
                      tip={`${e.name} · ${shortRange(e)} · ${e.city.name}${isPartner(e) ? ' · CO media partner' : ''}`}
                      label={`${e.name}, ${shortRange(e)}`}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
        {/* Outside .cal-in, as in the design: wraps within the card on phones. */}
        <div className="cal-legend">
          <span>
            <i />
            Confirmed dates
          </span>
          <span>
            <i
              style={{
                backgroundImage:
                  'repeating-linear-gradient(45deg,rgba(255,255,255,.6) 0 2px,transparent 2px 5px)',
              }}
            />
            Dates to confirm
          </span>
          <span>
            <i style={{ outline: '2px solid var(--brand)', outlineOffset: 1 }} />
            You’re going
          </span>
          <span>
            <i style={{ boxShadow: '0 0 0 2px var(--bg),0 0 0 4px var(--brand)' }} />
            Construction Owners media partner
          </span>
        </div>
      </div>
      {/* The calendar is one section: mid-page sits after it, before the footer spot. */}
      <BannerSlot page="calendar" position="mid-page" />
      <BannerSlot page="calendar" position="above-footer" />
      <CalendarTip />
    </div>
  )
}
