/**
 * List row (live site `rowHTML`): poster, name, date + place, tags, attendance
 * label and going button. Shared component: server-rendered on listing pages and
 * rendered in the browser for the filtered All events list.
 */
import Link from 'next/link'

import { EventTags } from '@/components/Chip'
import { GoingButton, GoingLabel } from '@/components/GoingButton'
import { Poster } from '@/components/Poster'
import { shortRange } from '@/lib/dates'
import { fullPlace } from '@/lib/format'
import { routes } from '@/lib/routes'
import type { Event } from '@/lib/types'

export function EventRow({ event }: { event: Event }) {
  const href = routes.event(event.slug)
  return (
    <article className="ev">
      <Link className="poster-link" href={href} tabIndex={-1}>
        <Poster event={event} city={false} />
      </Link>
      <div>
        <h4>
          <Link href={href}>{event.name}</Link>
        </h4>
        <p className="where">
          {shortRange(event)}, {fullPlace(event)}
        </p>
        <EventTags event={event} />
      </div>
      <div className="act">
        <GoingLabel eventId={event.id} />
        <GoingButton eventId={event.id} eventName={event.name} />
      </div>
    </article>
  )
}
