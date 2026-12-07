'use client'

/**
 * "Who’s going" sidebar box (design `.box`): "{N} going (you, {role})." plus the
 * organizer's expected attendance when set. Never names. Hidden when no one is going
 * and there's no organizer figure. The page renders the cached server summary; the
 * browser then loads the live one and adds the visitor's own unconfirmed pick.
 */
import { useTranslations } from 'next-intl'
import { useEffect } from 'react'

import { useVisitor } from '@/components/VisitorProvider'
import { ROLE_KEYS, type Role } from '@/data/options'
import type { GoingSummary } from '@/lib/types'

export function WhoGoing({
  eventId,
  summary,
  expected,
}: {
  eventId: string
  summary: GoingSummary
  /** Organizer's figure from the event ("12,000+ attendees"); shown even when no one is going. */
  expected: string | null
}) {
  const t = useTranslations('who')
  const tp = useTranslations('profile')
  const { me, synced, isGoing, summaryFor, pendingDelta, loadSummary } = useVisitor()
  useEffect(() => loadSummary(eventId), [eventId, loadSummary])
  const live = summaryFor(eventId)
  // Until the visitor state has loaded we can't tell whether the summary includes them.
  const delta = live && synced ? pendingDelta(eventId) : 0
  const total = Math.max(0, (live ?? summary).total + delta)
  const mine = isGoing(eventId) && me

  // Only real numbers: the attendance count from the database and the organizer's own figure.
  if (!total && !expected) return null
  return (
    <div className="box who">
      {total ? (
        <>
          <h3>{t('title')}</h3>
          <p>
            {mine
              ? t('summaryYou', {
                  count: total,
                  role: ROLE_KEYS[me.role as Role]
                    ? tp(`roles.${ROLE_KEYS[me.role as Role]}`)
                    : me.role,
                })
              : t('summary', { count: total })}
          </p>
        </>
      ) : null}
      {expected ? (
        <div className={total ? 'expected sep' : 'expected'}>
          <h3>{t('expected')}</h3>
          <p>
            {expected} <small>{t('organizerFigure')}</small>
          </p>
        </div>
      ) : null}
    </div>
  )
}
