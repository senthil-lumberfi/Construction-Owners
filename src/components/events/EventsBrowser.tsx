'use client'

/**
 * All events filter bar + list (design `renderEvents`).
 * Filtering runs in the browser as you type; the URL keeps the filters
 * (?q=&segment=&state=&month=&mine=1) so a filtered view can be shared.
 */
import { useMemo, useState, type ReactNode } from 'react'

import { MonthGroupedList } from '@/components/EventList'
import { useVisitor } from '@/components/VisitorProvider'
import { MONTHS, MONTH_SLUGS } from '@/data/options'
import { filterEvents } from '@/lib/filters'
import type { Event } from '@/lib/types'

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
  /** Mid-page banner spot, placed inside the month list. */
  mid?: ReactNode
}) {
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
          placeholder="Search by event, city or organizer"
          value={f.q}
          aria-label="Search"
          onChange={(e) => update({ q: e.target.value })}
        />
        <select
          id="fseg"
          aria-label="Segment"
          value={f.segment}
          onChange={(e) => update({ segment: e.target.value })}
        >
          <option value="">All segments</option>
          {segments.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.label}
            </option>
          ))}
        </select>
        <select
          id="fst"
          aria-label="State or province"
          value={f.state}
          onChange={(e) => update({ state: e.target.value })}
        >
          <option value="">All states and provinces</option>
          {states.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          id="fmo"
          aria-label="Month"
          value={f.month}
          onChange={(e) => update({ month: e.target.value })}
        >
          <option value="">Any month</option>
          {MONTHS.map((m, i) => (
            <option key={m} value={MONTH_SLUGS[i]}>
              {m}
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
          Only my events
        </label>
      </div>
      <div className="count-row">
        <span aria-live="polite">
          {waiting
            ? ''
            : `Showing ${shown.length === events.length ? 'all ' : ''}${shown.length} event${shown.length === 1 ? '' : 's'}`}
        </span>
        <button id="fclear" type="button" onClick={() => update(NO_FILTERS)}>
          Clear filters
        </button>
      </div>
      <div id="list">{waiting ? null : <MonthGroupedList events={shown} mid={mid} />}</div>
    </>
  )
}
