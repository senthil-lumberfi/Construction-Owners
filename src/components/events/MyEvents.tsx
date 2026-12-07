'use client'

/**
 * My events (design `renderMine`): "{N} events on your list, {first name}", the
 * "Add to my calendar (.ics)" button and the RSVPs grouped by month. The list is
 * every RSVP made with any email on this device (cookie + database), filled in
 * after hydration. With more than one email: an email tag on each row (masked,
 * n***@gmail.com) and a filter. "Forget this device" clears the cookie only.
 * RSVPs from both sites are listed; each links to the site it was made on, with a
 * "US" / "Canada" tag when the list has both.
 */
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'

import { EventRow } from '@/components/EventRow'
import { MonthGroupedList } from '@/components/EventList'
import { useToast, useVisitor } from '@/components/VisitorProvider'
import { ICS_FILENAME } from '@/lib/ics'
import { isLocale, type Locale } from '@/lib/locales'
import type { Event } from '@/lib/types'
import { useCurrentLocale, useRoutes } from '@/lib/use-routes'

export function MyEvents({
  crumbs,
  events,
  elsewhere = [],
  top10Href,
}: {
  /** Breadcrumb trail, shown above the title. */
  crumbs?: ReactNode
  /** All published events on this site, by date. */
  events: Event[]
  /** The other sites' events (for RSVPs made there). */
  elsewhere?: { locale: Locale; events: Event[] }[]
  top10Href: string | null
}) {
  const t = useTranslations('mine')
  const routes = useRoutes()
  const locale = useCurrentLocale()
  const { ready, goingBy, sites, emails, me, forgetDevice } = useVisitor()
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
  // Each site's events by id (this site first).
  const lists = new Map<Locale, Map<string, Event>>([
    [locale, new Map(events.map((e) => [e.id, e]))],
    ...elsewhere.map((o) => [o.locale, new Map(o.events.map((e) => [e.id, e]))] as const),
  ])
  // One row per email going: the event on the site its RSVP was made on, else on
  // whichever site still lists it.
  const rowsFor = (eventId: string) =>
    emailsFor(eventId).flatMap((visitorId) => {
      const made = sites[eventId]?.[visitorId]
      const order = [isLocale(made) ? made : locale, locale, ...lists.keys()]
      const site = order.find((l) => lists.get(l)?.has(eventId))
      return site ? [{ visitorId, site, event: lists.get(site)!.get(eventId)! }] : []
    })
  const ids = ready ? Object.keys(goingBy).filter((id) => rowsFor(id).length > 0) : []
  // Dates are the same on both sites; group by the first row's event.
  const mine = ids
    .map((id) => rowsFor(id)[0].event)
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.name.localeCompare(b.name))
  const bothSites = new Set(ids.flatMap((id) => rowsFor(id).map((r) => r.site))).size > 1
  const masked = (id: string) => used.find((m) => m.id === id)?.masked ?? null
  const first = me?.fullName.trim().split(/\s+/)[0]

  const forget = (
    <button type="button" className="linkbtn" onClick={() => void forgetDevice()}>
      {t('forget')}
    </button>
  )

  if (ready && !mine.length) {
    return (
      <>
        <div className="page-h">
          {crumbs}
          <h1 className="display">{t('title')}</h1>
          <p>{t('emptyLead')}</p>
        </div>
        <div className="empty">
          {t.rich(top10Href ? 'emptyBody' : 'emptyBodyNoTop10', {
            top10: (chunks) => <Link href={top10Href ?? routes.events()}>{chunks}</Link>,
            all: (chunks) => <Link href={routes.events()}>{chunks}</Link>,
          })}
        </div>
        {emails.length ? <p className="mine-forget">{forget}</p> : null}
      </>
    )
  }

  return (
    <>
      <div className="page-h">
        {crumbs}
        <h1 className="display">{t('title')}</h1>
        {ready ? (
          <>
            <p>
              {first
                ? t('countNamed', { count: mine.length, name: first })
                : t('count', { count: mine.length })}
            </p>
            <div className="mine-actions">
              <a
                className="btn sec"
                id="ics"
                href={`/api/my-events/ics?locale=${locale}`}
                download={ICS_FILENAME}
                onClick={() => toast(t('icsToast'))}
              >
                {t('ics')}
              </a>
              {forget}
            </div>
            {several ? (
              <div className="mail-filter" role="group" aria-label={t('filterLabel')}>
                {[{ id: 'all', masked: t('allEmails') }, ...used].map((m) => (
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
      {ready ? (
        <MonthGroupedList
          events={mine}
          renderRow={(e) =>
            rowsFor(e.id).map((r) => (
              <EventRow
                key={r.visitorId}
                event={r.event}
                visitorId={r.visitorId}
                emailTag={several ? masked(r.visitorId) : null}
                locale={r.site}
                siteTag={bothSites ? t(`siteTag.${r.site}`) : null}
              />
            ))
          }
        />
      ) : null}
    </>
  )
}
