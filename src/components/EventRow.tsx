/**
 * List row (reference `rowHTML`): mini poster, name, date + place, chips,
 * attendance line and going button. Shared component: rendered on the server for
 * listing pages and in the browser for the filtered All events list.
 */
import Link from 'next/link'

import { Chip, PartnerChip, SegmentChip } from '@/components/Chip'
import { GoingButton, GoingText } from '@/components/GoingButton'
import { Poster } from '@/components/Poster'
import { shortRange } from '@/lib/dates'
import { fullPlace, isPartner } from '@/lib/format'
import { routes } from '@/lib/routes'
import type { Event } from '@/lib/types'

export function EventChips({ event }: { event: Event }) {
  return (
    <>
      <SegmentChip segment={event.segment} />
      <Chip>{event.format}</Chip>
      {event.status === 'cancelled' ? <Chip>Cancelled</Chip> : null}
      {!event.datesConfirmed ? <Chip>Dates to confirm</Chip> : null}
      {isPartner(event) ? <PartnerChip /> : null}
    </>
  )
}

export function EventRow({ event, rank }: { event: Event; rank?: number }) {
  const href = routes.event(event.slug)
  return (
    <div className="row">
      {rank ? <span className="rk">{rank}</span> : null}
      <Link href={href} tabIndex={-1} aria-hidden="true">
        <Poster event={event} variant="mini" />
      </Link>
      <div className="info">
        <h3>
          <Link href={href}>{event.name}</Link>
        </h3>
        <p>
          {shortRange(event)}, {fullPlace(event)}
          {rank ? `. ${event.audience}.` : ''}
        </p>
        <div className="tags">
          <EventChips event={event} />
        </div>
      </div>
      <div className="act">
        <GoingText eventId={event.id} />
        <GoingButton eventId={event.id} eventName={event.name} />
      </div>
    </div>
  )
}
