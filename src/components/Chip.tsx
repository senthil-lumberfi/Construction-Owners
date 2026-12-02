/**
 * Live site chips and tags: `.chip` (link pill: quick links, related, featured in)
 * and `.tag` (row/event tags: segment dot, format, media partner, dates to confirm).
 * Shared component.
 */
import Link from 'next/link'
import type { ReactNode } from 'react'

import type { Event, Segment } from '@/lib/types'
import { cn } from '@/lib/utils'

export function Chip({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link className="chip" href={href}>
      {children}
    </Link>
  )
}

export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('tag', className)}>{children}</span>
}

export function SegmentTag({ segment }: { segment: Pick<Segment, 'label' | 'color'> }) {
  return (
    <Tag>
      <span className="dot" style={{ background: segment.color }} />
      {segment.label}
    </Tag>
  )
}

/** Segment, format, media partner and (optionally) dates-to-confirm tags. */
export function EventTags({
  event,
  showUnconfirmed = true,
}: {
  event: Event
  showUnconfirmed?: boolean
}) {
  return (
    <div className="tags">
      <SegmentTag segment={event.segment} />
      <Tag>{event.format}</Tag>
      {event.partnerType === 'partner' ? (
        <Tag className="co">Construction Owners media partner</Tag>
      ) : null}
      {event.status === 'cancelled' ? <Tag className="warn">Cancelled</Tag> : null}
      {showUnconfirmed && !event.datesConfirmed ? (
        <Tag className="warn">Dates to confirm</Tag>
      ) : null}
    </div>
  )
}
