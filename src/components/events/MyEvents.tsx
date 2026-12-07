'use client'

/**
 * My events (design `renderMine`): "{N} events on your list, {first name}", the
 * "Add to my calendar (.ics)" button and the RSVPs grouped by month. The list is
 * every RSVP made with any email on this device (cookie + database), filled in
 * after hydration. With more than one email: an email tag on each row (masked,
 * n***@gmail.com) and a filter. "Forget this device" clears the cookie only.
 */
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useState, type ReactNode } from 'react'

import { EventRow } from '@/components/EventRow'
import { MonthGroupedList } from '@/components/EventList'
import { useToast, useVisitor } from '@/components/VisitorProvider'
import { ICS_FILENAME } from '@/lib/ics'
import type { Event } from '@/lib/types'
import { useCurrentLocale, useRoutes } from '@/lib/use-routes'

export function MyEvents({
  crumbs,
  events,
  top10Href,
}: {
  /** Breadcrumb trail, shown above the title. */
  crumbs?: ReactNode
  /** All published events, by date. */
  events: Event[]
  top10Href: string | null
}) {
  const t = useTranslations('mine')
  const routes = useRoutes()
  const locale = useCurrentLocale()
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
            emailsFor(e.id).map((id) => (
              <EventRow key={id} event={e} visitorId={id} emailTag={several ? masked(id) : null} />
            ))
          }
        />
      ) : null}
    </>
  )
}
