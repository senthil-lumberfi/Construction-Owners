/**
 * Design `monthGrouped`: events grouped by start month, or a numbered list for
 * ranked guides. Shared component.
 */
import { useTranslations } from 'next-intl'
import { Fragment, type ReactNode } from 'react'

import { EventRow } from '@/components/EventRow'
import { groupByMonth } from '@/lib/filters'
import { DATES_TBA, monthLong } from '@/lib/dates'
import type { Event, GuideItem } from '@/lib/types'
import { useLang } from '@/lib/use-routes'

/** The banner spot goes after the second month, or after the list when it is shorter. */
const MID_AFTER = 2

export function MonthGroupedList({
  events,
  empty,
  mid,
  renderRow,
}: {
  events: Event[]
  /** Empty-list text; default "No events match…". */
  empty?: string
  /** Banner spot inside the list (All events). None when the list is empty. */
  mid?: ReactNode
  /** Custom rows for an event (My events: one row per email going). */
  renderRow?: (event: Event) => ReactNode
}) {
  const t = useTranslations('list')
  const lang = useLang()
  if (!events.length) return <div className="empty">{empty ?? t('noMatch')}</div>
  const groups = groupByMonth(events)
  const midAt = Math.min(MID_AFTER, groups.length) - 1
  return (
    <>
      {groups.map(({ month, events: list }, i) => (
        <Fragment key={month ?? 'tba'}>
          <div className="mgrp">
            <h2>{month === null ? DATES_TBA : monthLong(month, lang)}</h2>
            {list.map((e) =>
              renderRow ? (
                <Fragment key={e.id}>{renderRow(e)}</Fragment>
              ) : (
                <EventRow key={e.id} event={e} />
              ),
            )}
          </div>
          {i === midAt ? mid : null}
        </Fragment>
      ))}
    </>
  )
}

/** Ranked guide list: rank number plus the "why" blurb (or the audience). */
export function RankedList({ items }: { items: GuideItem[] }) {
  const t = useTranslations('list')
  if (!items.length) return <div className="empty">{t('noMatch')}</div>
  return (
    <div className="ranked" style={{ marginTop: 20 }}>
      {items.map(({ event, why }, i) => (
        <EventRow key={event.id} event={event} rank={i + 1} why={why} />
      ))}
    </div>
  )
}
