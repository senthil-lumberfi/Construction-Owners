'use client'

/**
 * "I'm going" / "✓ Going" toggle (reference `goingBtn` + `toggleGoing`).
 * First use opens the profile dialog; the pick is saved once it's submitted.
 * Phase 1 saves to localStorage; Phase 2 calls the markGoing server action.
 */
import { useToast, useVisitor } from '@/components/VisitorProvider'
import { shortName } from '@/lib/format'
import { cn } from '@/lib/utils'

export function GoingButton({
  eventId,
  eventName,
  small = true,
  idleVariant = 'pri',
  className,
}: {
  eventId: string
  eventName: string
  small?: boolean
  /** Style when not going: primary (default) or secondary (featured cards). */
  idleVariant?: 'pri' | 'sec'
  className?: string
}) {
  const { isGoing, requireProfile, markGoing, unmarkGoing } = useVisitor()
  const toast = useToast()
  const going = isGoing(eventId)

  async function onClick() {
    if (going) {
      unmarkGoing(eventId)
      toast('Removed from your events')
      return
    }
    if (!(await requireProfile())) return
    markGoing(eventId)
    toast(`Added ${shortName({ name: eventName })} to My events`)
  }

  return (
    <button
      type="button"
      className={cn('btn', going ? 'going' : idleVariant, small && 'sm', className)}
      aria-pressed={going}
      onClick={onClick}
    >
      {going ? '✓ Going' : 'I’m going'}
    </button>
  )
}

/**
 * Short attendance line on rows (reference `goingShort`). `baseCount` is the
 * server total excluding this visitor (always 0 in Phase 1).
 */
export function GoingText({ eventId, baseCount = 0 }: { eventId: string; baseCount?: number }) {
  const { isGoing } = useVisitor()
  const n = baseCount + (isGoing(eventId) ? 1 : 0)
  return <small>{n ? `${n} going` : 'Be the first to say you’re going'}</small>
}
