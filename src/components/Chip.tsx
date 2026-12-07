/**
 * Design chips (`.chip`): link pills (quick links, "Featured in"), the segment chip
 * with its color dot, format, "Dates to confirm" and the media partner chip.
 * Shared component.
 */
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

import { UiIcon } from '@/components/icons'
import type { Event, Segment } from '@/lib/types'
import { hasContent } from '@/lib/hasContent'

export function Chip({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link className="chip" href={href}>
      {children}
    </Link>
  )
}

export function SegmentChip({ segment }: { segment: Pick<Segment, 'label' | 'color'> }) {
  return (
    <span className="chip">
      <span className="dot" style={{ background: segment.color }} />
      {segment.label}
    </span>
  )
}

/** Design `mpChip()`. */
export function PartnerChip() {
  const t = useTranslations('event')
  return (
    <span className="chip partner">
      <UiIcon name="mic" />
      {t('partnerChip')}
    </span>
  )
}

/** Segment, format, cancelled, "Dates to confirm" and media partner chips (design order). */
export function EventChips({ event }: { event: Event }) {
  const t = useTranslations('event')
  return (
    <>
      <SegmentChip segment={event.segment} />
      {hasContent(event.format) ? <span className="chip">{event.format}</span> : null}
      {event.status === 'cancelled' ? <span className="chip cancel">{t('cancelled')}</span> : null}
      {event.datesConfirmed ? null : <span className="chip">{t('datesToConfirm')}</span>}
      {event.partnerType === 'partner' ? <PartnerChip /> : null}
    </>
  )
}
