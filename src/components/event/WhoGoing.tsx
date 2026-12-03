'use client'

/**
 * "Who's going" sidebar box (live site `#who`): total plus a count per role,
 * most first, and the organizer's expected attendance when set. Never names.
 * Hidden when no one is going and there's no organizer figure. The page renders the cached server summary; the browser
 * then loads the live one and adds the visitor's own unconfirmed pick (by role).
 */
import { useEffect } from 'react'

import { useVisitor } from '@/components/VisitorProvider'
import { ROLE_PLURALS, ROLES, type Role } from '@/data/options'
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
  const { me, synced, summaryFor, pendingDelta, loadSummary } = useVisitor()
  useEffect(() => loadSummary(eventId), [eventId, loadSummary])
  const live = summaryFor(eventId)
  const base = live ?? summary
  const counts = { ...base.byRole }
  let total = base.total
  // Until the visitor state has loaded we can't tell whether the summary includes them.
  const delta = live && synced ? pendingDelta(eventId) : 0
  if (delta) {
    const role: Role = me?.role ?? 'Other'
    counts[role] = Math.max(0, (counts[role] ?? 0) + delta)
    total = Math.max(0, total + delta)
  }
  const rows = ROLES.map((r) => [r, counts[r] ?? 0] as const)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])

  // Only real numbers: the attendance count from the database and the organizer's own figure.
  if (!total && !expected) return null
  return (
    <div className="side-box who">
      {total ? (
        <>
          <h3>
            {total} {total === 1 ? 'person is' : 'people are'} going
          </h3>
          <ul>
            {rows.map(([role, n]) => (
              <li key={role}>
                <span>{ROLE_PLURALS[role]}</span>
                <span>{n}</span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {expected ? (
        <div className={total ? 'expected sep' : 'expected'}>
          <h3>Expected attendance</h3>
          <p>
            {expected} <small>(organizer’s figure)</small>
          </p>
        </div>
      ) : null}
    </div>
  )
}
