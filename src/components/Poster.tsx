/**
 * The signature event tile (reference `poster()`): segment-colored block with a
 * brand stripe, month + day range, faint segment icon, name + city.
 * Text scales with the tile's own width via container queries (CSS `.poster`).
 * Shared (server + client) component: no hooks, no server-only imports.
 */
import type { CSSProperties } from 'react'

import { SegmentIcon } from '@/components/icons'
import { posterDays, posterMonth } from '@/lib/dates'
import { shortName } from '@/lib/format'
import type { Event } from '@/lib/types'
import { cn } from '@/lib/utils'

export type PosterVariant = 'default' | 'mini' | 'tile'

export type PosterEvent = Pick<Event, 'name' | 'startDate' | 'endDate' | 'segment' | 'city'>

export function Poster({
  event,
  variant = 'default',
  badge,
  className,
}: {
  event: PosterEvent
  variant?: PosterVariant
  /** Badge text ("Most anticipated"), or "mp" for the media partner badge. */
  badge?: string | null
  className?: string
}) {
  const style = { '--seg': event.segment.color } as CSSProperties
  const showName = variant === 'default'
  return (
    <span
      className={cn(
        'poster',
        event.segment.lightBackground && 'light',
        variant !== 'default' && variant,
        className,
      )}
      style={style}
    >
      {badge ? (
        <span className={cn('badge', badge === 'mp' && 'mp')}>
          {badge === 'mp' ? 'Media partner' : badge}
        </span>
      ) : null}
      <span className="when">
        <span className="m">{posterMonth(event)}</span>
        <span className="d">{posterDays(event)}</span>
      </span>
      <span className="art">
        <SegmentIcon name={event.segment.icon} />
      </span>
      {showName ? (
        <span className="nm">
          <b>{shortName(event)}</b>
          <small>{event.city.name}</small>
        </span>
      ) : null}
    </span>
  )
}
