/** Explore tiles: segment card, state link, month link (reference home sections). */
import Link from 'next/link'
import type { CSSProperties } from 'react'

import { SegmentIcon } from '@/components/icons'
import { plural } from '@/lib/format'
import { routes } from '@/lib/routes'
import type { MonthCount, Region, Segment } from '@/lib/types'
import { cn } from '@/lib/utils'

export function SegmentCard({ segment, count }: { segment: Segment; count: number }) {
  return (
    <Link className="seg-card" href={routes.segment(segment.slug)}>
      <span
        className={cn('ic', segment.lightBackground && 'light')}
        style={{ '--seg': segment.color } as CSSProperties}
      >
        <SegmentIcon name={segment.icon} />
      </span>
      <span>
        <b>{segment.label}</b>
        <small>{plural(count, 'event')}</small>
      </span>
    </Link>
  )
}

export function StateLink({ region, count }: { region: Region; count: number }) {
  return (
    <Link className="st" href={routes.region(region.slug)}>
      <span className="ab">{region.code}</span>
      {region.name}
      <span className="n">{count}</span>
    </Link>
  )
}

export function MonthLink({ month }: { month: MonthCount }) {
  return (
    <Link
      href={routes.month(month.slug)}
      aria-label={`${month.name}, ${plural(month.count, 'event')}`}
    >
      {month.short}
      <span>{month.count}</span>
    </Link>
  )
}
