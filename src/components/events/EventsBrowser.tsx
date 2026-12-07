'use client'

/**
 * All events filter bar + list (design `renderEvents`).
 * Filtering runs in the browser as you type; the URL keeps the filters
 * (?q=&segment=&state=&month=&mine=1) so a filtered view can be shared.
 */
import { useTranslations } from 'next-intl'
import { useMemo, useState, type ReactNode } from 'react'

import { MonthGroupedList } from '@/components/EventList'
import { useVisitor } from '@/components/VisitorProvider'
import { MONTH_SLUGS } from '@/data/options'
import { monthLong } from '@/lib/dates'
import { filterEvents } from '@/lib/filters'
import type { Event } from '@/lib/types'
import { useLang } from '@/lib/use-routes'

export interface BrowserFilters {
  q: string
  segment: string
  state: string
  /** Month slug ("january") or "" */
  month: string
  mine: boolean
}

export const NO_FILTERS: BrowserFilters = { q: '', segment: '', state: '', month: '', mine: false }

function toSearch(f: BrowserFilters): string {
  const p = new URLSearchParams()
  if (f.q.trim()) p.set('q', f.q.trim())
  if (f.segment) p.set('segment', f.segment)
  if (f.state) p.set('state', f.state)
  if (f.month) p.set('month', f.month)
  if (f.mine) p.set('mine', '1')
  const s = p.toString()
  return s ? `?${s}` : ''
}

export function EventsBrowser({
  events,
  segments,
  states,
  initial,
  mid,
}: {
  events: Event[]
  segments: { slug: string; label: string }[]
  states: { slug: string; name: string }[]
  initial: BrowserFilters
  /** Banner spot, placed inside the month list. */
  mid?: ReactNode
}) {
  const t = useTranslations('browser')
  const lang = useLang()
  const { going, ready } = useVisitor()
  const [f, setF] = useState<BrowserFilters>(initial)

  const update = (patch: Partial<BrowserFilters>) => {
    const next = { ...f, ...patch }
    setF(next)
    window.history.replaceState(null, '', `${window.location.pathname}${toSearch(next)}`)
  }

  const shown = useMemo(
    () =>
      filterEvents(events, {
        q: f.q,
        segment: f.segment || undefined,
        region: f.state || undefined,
        month: f.month || undefined,
        ids: f.mine ? going : undefined,
      }),
    [events, f, going],
  )

  // "Only my events" depends on localStorage; render nothing until it is read.
  const waiting = f.mine && !ready

  return (
    <>
      <div className="filters" id="filters" role="search">
        <input
          id="fq"
          placeholder={t('searchPlaceholder')}
          value={f.q}
          aria-label={t('search')}
          onChange={(e) => update({ q: e.target.value })}
        />
        <select
          id="fseg"
          aria-label={t('segment')}
          value={f.segment}
          onChange={(e) => update({ segment: e.target.value })}
        >
          <option value="">{t('allSegments')}</option>
          {segments.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.label}
            </option>
          ))}
        </select>
        <select
          id="fst"
          aria-label={t('state')}
          value={f.state}
          onChange={(e) => update({ state: e.target.value })}
        >
          <option value="">{t('allStates')}</option>
          {states.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          id="fmo"
          aria-label={t('month')}
          value={f.month}
          onChange={(e) => update({ month: e.target.value })}
        >
          <option value="">{t('anyMonth')}</option>
          {MONTH_SLUGS.map((slug, i) => (
            <option key={slug} value={slug}>
              {monthLong(i, lang)}
            </option>
          ))}
        </select>
        <label className="ck">
          <input
            type="checkbox"
            id="fmine"
            checked={f.mine}
            onChange={(e) => update({ mine: e.target.checked })}
          />{' '}
          {t('onlyMine')}
        </label>
      </div>
      <div className="count-row">
        <span aria-live="polite">
          {waiting
            ? ''
            : shown.length === events.length
              ? t('showingAll', { count: shown.length })
              : t('showing', { count: shown.length })}
        </span>
        <button id="fclear" type="button" onClick={() => update(NO_FILTERS)}>
          {t('clear')}
        </button>
      </div>
      <div id="list">{waiting ? null : <MonthGroupedList events={shown} mid={mid} />}</div>
    </>
  )
}
