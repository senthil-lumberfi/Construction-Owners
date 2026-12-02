/** Explore tiles from the live home page: segment tile, state link, month link. */
import Link from 'next/link'

import { SegmentIcon } from '@/components/icons'
import { plural } from '@/lib/format'
import { routes } from '@/lib/routes'
import type { MonthCount, Region, Segment } from '@/lib/types'

export function SegmentTile({ segment, count }: { segment: Segment; count: number }) {
  return (
    <Link className="seg-tile" href={routes.segment(segment.slug)}>
      <span
        className="seg-ic"
        style={{
          background: segment.color,
          ...(segment.lightBackground ? { color: '#13233A' } : {}),
        }}
      >
        <SegmentIcon name={segment.icon} />
      </span>
      <span>
        <b>{segment.label}</b>
        <span>{plural(count, 'event')}</span>
      </span>
    </Link>
  )
}

export function StateLink({ region, count }: { region: Region; count: number }) {
  return (
    <Link className="st" href={routes.region(region.slug)}>
      <span className="l">
        <span className="code">{region.code}</span>
        <b>{region.name}</b>
      </span>
      <span>{count}</span>
    </Link>
  )
}

export function MonthLink({ month }: { month: MonthCount }) {
  return (
    <Link href={routes.month(month.slug)}>
      {month.short}
      <span>{month.count}</span>
    </Link>
  )
}
