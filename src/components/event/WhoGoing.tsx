'use client'

/**
 * "Who's going" sidebar box (live site `#who`): total plus a count per role,
 * most first. Never names. Phase 1: the server summary is zero and the visitor's
 * own pick (with their role) is added in the browser.
 */
import { useVisitor } from '@/components/VisitorProvider'
import { ROLE_PLURALS, ROLES, type Role } from '@/data/options'
import type { GoingSummary } from '@/lib/types'

export function WhoGoing({ eventId, summary }: { eventId: string; summary: GoingSummary }) {
  const { isGoing, me } = useVisitor()
  const counts = { ...summary.byRole }
  let total = summary.total
  if (isGoing(eventId)) {
    const role: Role = me?.role ?? 'Other'
    counts[role] = (counts[role] ?? 0) + 1
    total += 1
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
