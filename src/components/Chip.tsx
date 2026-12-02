/** Chips (reference `.chip`, segment dot chip, `mpChip()`). Shared component. */
import Link from 'next/link'
import type { ReactNode } from 'react'

import { UiIcon } from '@/components/icons'
import type { Segment } from '@/lib/types'
import { cn } from '@/lib/utils'

export function Chip({
  children,
  href,
  className,
}: {
  children: ReactNode
  href?: string
  className?: string
}) {
  if (href) {
    return (
      <Link className={cn('chip', className)} href={href}>
        {children}
      </Link>
    )
  }
  return <span className={cn('chip', className)}>{children}</span>
}

export function SegmentChip({ segment }: { segment: Pick<Segment, 'label' | 'color'> }) {
  return (
    <Chip>
      <span className="dot" style={{ background: segment.color }} aria-hidden="true" />
      {segment.label}
    </Chip>
  )
}

export function PartnerChip() {
  return (
    <span className="chip partner">
      <UiIcon name="mic" />
      Construction Owners media partner
    </span>
  )
}
