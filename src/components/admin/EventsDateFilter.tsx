'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'

import styles from './EventsDateFilter.module.css'

/**
 * Above the Events list: quick filters for events with and without dates. Undated
 * events are hidden from the site unless Site settings shows them, so this is where
 * editors find them to add dates. Each link is an ordinary list filter (editable in
 * the Filters panel).
 */
const FILTERS = [
  { key: 'all', label: 'All events', exists: null },
  { key: 'undated', label: 'Dates to be announced', exists: 'false' },
  { key: 'dated', label: 'With dates', exists: 'true' },
] as const

const PARAM = 'where[or][0][and][0][startDate][exists]'

export function EventsDateFilter() {
  const pathname = usePathname()
  const params = useSearchParams()
  const current = params.get(PARAM)
  const hasOtherFilter = [...params.keys()].some((k) => k.startsWith('where') && k !== PARAM)

  return (
    <nav className={styles.bar} aria-label="Filter by dates">
      {FILTERS.map((f) => {
        const next = new URLSearchParams()
        // Keep sorting, page size and locale; reset the page and any other filter.
        for (const k of ['sort', 'limit', 'locale', 'search']) {
          const v = params.get(k)
          if (v) next.set(k, v)
        }
        if (f.exists) next.set(PARAM, f.exists)
        const active = f.exists
          ? current === f.exists && !hasOtherFilter
          : !current && !hasOtherFilter
        const qs = next.toString()
        return (
          <Link
            key={f.key}
            href={qs ? `${pathname}?${qs}` : pathname}
            className={active ? `${styles.link} ${styles.on}` : styles.link}
            aria-current={active ? 'true' : undefined}
          >
            {f.label}
          </Link>
        )
      })}
    </nav>
  )
}
