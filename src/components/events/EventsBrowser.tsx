'use client'

/**
 * All events filter bar + list (live site `renderEvents` / `renderList`).
 * Filtering runs in the browser as you type; the URL keeps the filters
 * (?q=&segment=&state=&month=&mine=1) so a filtered view can be shared.
 */
import { useMemo, useState } from 'react'

import { MonthGroupedList } from '@/components/EventList'
import { useVisitor } from '@/components/VisitorProvider'
import { MONTHS, MONTH_SLUGS } from '@/data/options'
import { filterEvents } from '@/lib/filters'
import type { Event, Sponsor } from '@/lib/types'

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
  sponsor,
  initial,
}: {
  events: Event[]
  segments: { slug: string; label: string }[]
  states: { slug: string; name: string }[]
  sponsor: Sponsor | null
  initial: BrowserFilters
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
      <div className="filters" role="search">
        <label className="sr" htmlFor="q">
          Search events
        </label>
        <input
          id="q"
          type="search"
          placeholder="Search by event, city or organizer"
          value={f.q}
          onChange={(e) => update({ q: e.target.value })}
        />
        <label className="sr" htmlFor="fg">
          Segment
        </label>
        <select
          id="fg"
          className="sel"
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
        <label className="sr" htmlFor="fs">
          State or province
        </label>
        <select
          id="fs"
          className="sel"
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
        <label className="sr" htmlFor="fm">
          Month
        </label>
        <select
          id="fm"
          className="sel"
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
        <label className="chk">
          <input
            type="checkbox"
            id="fmine"
            checked={f.mine}
            onChange={(e) => update({ mine: e.target.checked })}
          />{' '}
          Only my events
        </label>
      </div>
      <div className="result-meta">
        <span aria-live="polite">
          {waiting
            ? ''
            : shown.length === events.length
              ? `Showing all ${events.length} events`
              : `Showing ${shown.length} of ${events.length} events`}
        </span>
        <button className="linkbtn" type="button" onClick={() => update(NO_FILTERS)}>
          Clear filters
        </button>
      </div>
      <div>
        {waiting ? null : (
          <MonthGroupedList
            events={shown}
            sponsor={sponsor}
            empty="No events match these filters. Try another segment or state, or clear the search."
          />
        )}
      </div>
    </>
  )
}
