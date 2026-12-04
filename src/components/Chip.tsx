/**
 * Design chips (`.chip`): link pills (quick links, "Featured in"), the segment chip
 * with its color dot, format, "Dates to confirm" and the media partner chip.
 * Shared component.
 */
import Link from 'next/link'
import type { ReactNode } from 'react'

import { UiIcon } from '@/components/icons'
import type { Event, Segment } from '@/lib/types'
import { hasContent } from '@/lib/hasContent'

export function Chip({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link className="chip" href={href}>
      {children}
    </Link>
  )
}

export function SegmentChip({ segment }: { segment: Pick<Segment, 'label' | 'color'> }) {
  return (
    <span className="chip">
      <span className="dot" style={{ background: segment.color }} />
      {segment.label}
    </span>
  )
}

/** Design `mpChip()`. */
export function PartnerChip() {
  return (
    <span className="chip partner">
      <UiIcon name="mic" />
      Construction Owners media partner
    </span>
  )
}

/** Segment, format, cancelled, "Dates to confirm" and media partner chips (design order). */
export function EventChips({ event }: { event: Event }) {
  return (
    <>
      <SegmentChip segment={event.segment} />
      {hasContent(event.format) ? <span className="chip">{event.format}</span> : null}
      {event.status === 'cancelled' ? <span className="chip cancel">Cancelled</span> : null}
      {event.datesConfirmed ? null : <span className="chip">Dates to confirm</span>}
      {event.partnerType === 'partner' ? <PartnerChip /> : null}
    </>
  )
}
