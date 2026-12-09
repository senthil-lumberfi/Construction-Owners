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
import { isDated } from '@/lib/dates'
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

/**
 * Segment, event type, cancelled, "Dates to confirm" and media partner chips (design
 * order). `allSegments` (event page) shows every segment, main first; lists show the main one.
 */
export function EventChips({ event, allSegments }: { event: Event; allSegments?: boolean }) {
  const t = useTranslations('event')
  return (
    <>
      {(allSegments ? event.segments : [event.segment]).map((s) => (
        <SegmentChip key={s.id} segment={s} />
      ))}
      {hasContent(event.format) ? <span className="chip">{event.format}</span> : null}
      {event.status === 'cancelled' ? <span className="chip cancel">{t('cancelled')}</span> : null}
      {/* Undated events already say "Dates to be announced". */}
      {event.datesConfirmed || !isDated(event) ? null : (
        <span className="chip">{t('datesToConfirm')}</span>
      )}
      {event.partnerType === 'partner' ? <PartnerChip /> : null}
    </>
  )
}
