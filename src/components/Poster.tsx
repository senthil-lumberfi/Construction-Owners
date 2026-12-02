/**
 * The signature event tile (live site `poster()`): segment-colored block with a
 * brand stripe, faint segment icon, optional rank, month + day range, optional
 * short name, and city. Size is set by the container's CSS (.feature, .tcard,
 * .urow, .ev, .ranked, .detail, .rel). Shared component: no hooks.
 */
import { SegmentIcon } from '@/components/icons'
import { posterDays, posterMonth } from '@/lib/dates'
import type { Event } from '@/lib/types'
import { cn } from '@/lib/utils'

export type PosterEvent = Pick<
  Event,
  'name' | 'startDate' | 'endDate' | 'segment' | 'city' | 'region'
>

/** Live site `shortName`: drop a trailing year, cap at ~46 characters on a word break. */
export function posterName(name: string): string {
  const n = name.replace(/ 20\d\d$/, '')
  if (n.length <= 46) return n
  return n.slice(0, 46).replace(/\s\S*$/, '') + '…'
}

export function Poster({
  event,
  name = false,
  city = true,
  rank,
  className,
}: {
  event: PosterEvent
  /** Show the short event name (hero feature, event page). */
  name?: boolean
  /** Show the city line (default true). */
  city?: boolean
  /** Rank number inside the tile (home top 10). */
  rank?: number
  className?: string
}) {
  return (
    <div
      className={cn('poster', event.segment.lightBackground && 'light', className)}
      style={{ background: event.segment.color }}
      aria-hidden="true"
    >
      <span className="stripe" />
      <span className="ic">
        <SegmentIcon name={event.segment.icon} />
      </span>
      {rank ? <span className="rank">{rank}</span> : null}
      <div className="pd">
        <span className="mo">{posterMonth(event)}</span>
        {posterDays(event)}
      </div>
      <div>
        {name ? <div className="pn">{posterName(event.name)}</div> : null}
        {city ? (
          <div className="pc">
            {event.city.name}
            {event.region.country === 'CA' ? ', Canada' : ''}
          </div>
        ) : null}
      </div>
    </div>
  )
}
