'use client'

/**
 * "I’m going" / "✓ Going" toggle (design `goingBtn` / `toggleGoing`).
 * "I’m going" always opens the RSVP popup (prefilled on a returning device); the
 * RSVP goes to the email typed there. When going, it opens the "Remove from My
 * events?" dialog instead. Going covers every email on this device: "✓ Going
 * (2 emails)" when more than one of them is going.
 */
import { useVisitor } from '@/components/VisitorProvider'
import { cn } from '@/lib/utils'

export function GoingButton({
  eventId,
  eventName,
  visitorId,
  small = true,
  secondary = false,
}: {
  eventId: string
  eventName: string
  /** My events rows: this button is for one email's RSVP only. */
  visitorId?: string
  small?: boolean
  /** Featured cards: grey button instead of orange when not going. */
  secondary?: boolean
}) {
  const { isGoing, goingEmails, openRsvp, requestRemove } = useVisitor()
  const emails = goingEmails(eventId)
  const going = visitorId ? emails.includes(visitorId) : isGoing(eventId)
  const n = visitorId ? 1 : emails.length

  async function onClick() {
    // Removing is never instant: confirm with a reason first (toast with Undo after).
    if (going) await requestRemove(eventId, eventName, visitorId)
    else await openRsvp(eventId, eventName)
  }

  return (
    <button
      type="button"
      className={cn('btn', going ? 'going' : secondary ? 'sec' : 'pri', small && 'sm')}
      aria-pressed={going}
      onClick={onClick}
    >
      {going ? (n > 1 ? `✓ Going (${n} emails)` : '✓ Going') : 'I’m going'}
    </button>
  )
}

/** Live going total incl. this visitor's pick (counts arrive from /api/visitor). */
export function useGoingCount(eventId: string) {
  const { isGoing, goingCount } = useVisitor()
  return { n: goingCount(eventId), mine: isGoing(eventId) }
}

/** Row count (design `goingShort`): nothing until someone is going (only real counts). */
export function GoingLabel({ eventId }: { eventId: string }) {
  const { n } = useGoingCount(eventId)
  return n ? <small>{n} going</small> : null
}
