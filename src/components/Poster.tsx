/**
 * The event tile (design `poster()`): segment-colored block with a brand stripe,
 * month + day range, faint segment icon and, on full-size posters, the short name
 * and city. `mini` (list rows, "Coming up next") and `tile` (Top 10, related) drop
 * the name. Sizes scale with the poster's own width (container queries in the CSS).
 * Shared component (server and client).
 */
import { useTranslations } from 'next-intl'
import type { CSSProperties } from 'react'

import { SegmentIcon } from '@/components/icons'
import { posterDays, posterMonth } from '@/lib/dates'
import { shortName } from '@/lib/format'
import type { Event } from '@/lib/types'
import { useLang } from '@/lib/use-routes'
import { cn } from '@/lib/utils'

export type PosterEvent = Pick<Event, 'name' | 'startDate' | 'endDate' | 'segment' | 'city'>

export function Poster({
  event,
  badge,
  variant,
}: {
  event: PosterEvent
  /** "mp" shows the "Media partner" badge; any other text is shown as is. */
  badge?: string | null
  variant?: 'mini' | 'tile'
}) {
  const t = useTranslations('event')
  const lang = useLang()
  return (
    <span
      className={cn('poster', event.segment.lightBackground && 'light', variant)}
      style={{ '--seg': event.segment.color } as CSSProperties}
      aria-hidden="true"
    >
      {badge ? (
        <span className={cn('badge', badge === 'mp' && 'mp')}>
          {badge === 'mp' ? t('partnerBadge') : badge}
        </span>
      ) : null}
      <span className="when">
        <span className="m">{posterMonth(event, lang)}</span>
        <span className="d">{posterDays(event)}</span>
      </span>
      <span className="art">
        <SegmentIcon name={event.segment.icon} />
      </span>
      {variant ? null : (
        <span className="nm">
          <b>{shortName(event)}</b>
          <small>{event.city.name}</small>
        </span>
      )}
    </span>
  )
}
