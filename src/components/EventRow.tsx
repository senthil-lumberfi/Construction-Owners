/**
 * List row (design `rowHTML`): mini poster, name, dates + place, chips, going count
 * and button. Ranked guides add the rank number and the "why" line (or the audience).
 * Shared component: server-rendered on listing pages, rendered in the browser on
 * All events and My events.
 */
import Link from 'next/link'

import { EventChips } from '@/components/Chip'
import { GoingButton, GoingLabel } from '@/components/GoingButton'
import { Poster } from '@/components/Poster'
import { shortRange } from '@/lib/dates'
import { fullPlace } from '@/lib/format'
import { routes } from '@/lib/routes'
import type { Event } from '@/lib/types'

export function EventRow({
  event,
  rank,
  why,
}: {
  event: Event
  rank?: number
  /** Ranked guides: "why it made the list"; falls back to the audience. */
  why?: string | null
}) {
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
          {rank ? `. ${why || `${event.audience}.`}` : ''}
        </p>
        <div className="tags">
          <EventChips event={event} />
        </div>
      </div>
      <div className="act">
        <GoingLabel eventId={event.id} />
        <GoingButton eventId={event.id} eventName={event.name} />
      </div>
    </div>
  )
}
