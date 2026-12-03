'use client'

/**
 * "I’m going" / "✓ Going" toggle (design `goingBtn` / `toggleGoing`).
 * First use opens the profile dialog; the pick is saved once it's submitted.
 * The button flips straight away; the markGoing server action confirms it.
 * When already going, it opens the "Remove from My events?" dialog instead.
 */
import { useToast, useVisitor } from '@/components/VisitorProvider'
import { shortName } from '@/lib/format'
import { cn } from '@/lib/utils'

export function GoingButton({
  eventId,
  eventName,
  small = true,
  secondary = false,
}: {
  eventId: string
  eventName: string
  small?: boolean
  /** Featured cards: grey button instead of orange when not going. */
  secondary?: boolean
}) {
  const { isGoing, requireProfile, markGoing, requestRemove } = useVisitor()
  const toast = useToast()
  const going = isGoing(eventId)

  async function onClick() {
    // Removing is never instant: confirm with a reason first (toast with Undo after).
    if (going) {
      await requestRemove(eventId, eventName)
      return
    }
    if (!(await requireProfile('going'))) return
    toast(`Added ${shortName({ name: eventName })} to My events`)
    await markGoing(eventId)
  }

  return (
    <button
      type="button"
      className={cn('btn', going ? 'going' : secondary ? 'sec' : 'pri', small && 'sm')}
      aria-pressed={going}
      onClick={onClick}
    >
      {going ? '✓ Going' : 'I’m going'}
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
