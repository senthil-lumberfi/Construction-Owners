'use client'

/**
 * "I'm going" / "You're going ✓" toggle (live site `toggleGoing`).
 * First use opens the profile dialog; the pick is saved once it's submitted.
 * Phase 1 saves to localStorage; Phase 2 calls the markGoing server action.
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
  const { isGoing, requireProfile, markGoing, unmarkGoing } = useVisitor()
  const toast = useToast()
  const going = isGoing(eventId)

  async function onClick() {
    if (going) {
      unmarkGoing(eventId)
      toast(`Removed ${eventName} from your events.`)
      return
    }
    if (!(await requireProfile('going'))) return
    markGoing(eventId)
    toast(`You’re going to ${eventName}.`)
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

/** Going count incl. this visitor. `baseCount` = server total excluding them (0 in Phase 1). */
function useGoingCount(eventId: string, baseCount: number) {
  const { isGoing } = useVisitor()
  const mine = isGoing(eventId)
  return { n: baseCount + (mine ? 1 : 0), mine }
}

/** Row label (live site `goingLabel`). */
export function GoingLabel({ eventId, baseCount = 0 }: { eventId: string; baseCount?: number }) {
  const { n, mine } = useGoingCount(eventId, baseCount)
  const text = !n
    ? 'Be the first to say you’re going'
    : mine && n === 1
      ? 'You’re going'
      : `${n} going`
  return <span className="going-n">{text}</span>
}

/** "Coming up next" line (live site `goingShort`): empty when nobody is going. */
export function GoingShort({ eventId, baseCount = 0 }: { eventId: string; baseCount?: number }) {
  const { n } = useGoingCount(eventId, baseCount)
  return <div className="g">{n ? `${n} going` : ''}</div>
}
