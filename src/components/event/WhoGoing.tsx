'use client'

/**
 * "Who's going" sidebar box (live site `#who`): total plus a count per role,
 * most first. Never names. The page renders the cached server summary; the browser
 * then loads the live one and adds the visitor's own unconfirmed pick (by role).
 */
import { useEffect } from 'react'

import { useVisitor } from '@/components/VisitorProvider'
import { ROLE_PLURALS, ROLES, type Role } from '@/data/options'
import type { GoingSummary } from '@/lib/types'

export function WhoGoing({ eventId, summary }: { eventId: string; summary: GoingSummary }) {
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
      ) : (
        <>
          <h3>Who’s going</h3>
          <div style={{ color: 'var(--muted)', fontSize: 14.5 }}>
            No one yet. Say you’re going and we’ll show how many owners, finance leaders and others
            will be there.
          </div>
        </>
      )}
    </div>
  )
}
