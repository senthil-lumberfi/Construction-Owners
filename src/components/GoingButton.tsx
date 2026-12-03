'use client'

/**
 * "I'm going" / "You're going ✓" toggle (live site `toggleGoing`).
 * First use opens the profile dialog; the pick is saved once it's submitted.
 * The button flips straight away; the markGoing server action confirms it.
 * When already going, it opens the "Remove from My events?" dialog instead.
 */
import { useToast, useVisitor } from '@/components/VisitorProvider'
import { cn } from '@/lib/utils'

export function GoingButton({
  eventId,
  eventName,
  small = true,
  className,
}: {
  eventId: string
  eventName: string
  small?: boolean
  className?: string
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
    toast(`You’re going to ${eventName}.`)
    await markGoing(eventId)
  }

  return (
    <button
      type="button"
      className={cn('btn', small && 'sm', going && 'is-going', className)}
      aria-pressed={going}
      onClick={onClick}
    >
      {going ? 'You’re going ✓' : 'I’m going'}
    </button>
  )
}

/** Live going total incl. this visitor's pick (counts arrive from /api/visitor). */
function useGoingCount(eventId: string) {
  const { isGoing, goingCount } = useVisitor()
  return { n: goingCount(eventId), mine: isGoing(eventId) }
}

/** Row label (live site `goingLabel`). */
export function GoingLabel({ eventId }: { eventId: string }) {
  const { n, mine } = useGoingCount(eventId)
  // Nothing until someone is going: only real counts are shown.
  if (!n) return null
  return <span className="going-n">{mine && n === 1 ? 'You’re going' : `${n} going`}</span>
}

/** "Coming up next" line (live site `goingShort`): empty when nobody is going. */
export function GoingShort({ eventId }: { eventId: string }) {
  const { n } = useGoingCount(eventId)
  return <div className="g">{n ? `${n} going` : ''}</div>
}
