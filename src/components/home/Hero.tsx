import Form from 'next/form'
import Link from 'next/link'

import { Poster } from '@/components/Poster'
import { range } from '@/lib/dates'
import { place } from '@/lib/format'
import { routes } from '@/lib/routes'
import type { HomeData } from '@/lib/types'

/** Home hero (live site `section.hero`): H1, live count, search, quick links, feature. */
export function Hero({
  eventCount,
  hero,
  quickLinks,
}: Pick<HomeData, 'eventCount' | 'hero' | 'quickLinks'>) {
  return (
    <section className="hero">
      <div>
        <h1>Find the construction events worth the trip</h1>
        <p className="sub">
          {eventCount} trade shows, conventions and association meetings across the US and Canada in
          2027, picked for the people who run construction companies.
        </p>
        {/* Plain GET form: works without JS; next/form makes it a client navigation. */}
        <Form className="searchbar" role="search" action="/events">
          <label className="sr" htmlFor="hq">
            Search events
          </label>
          <input
            id="hq"
            name="q"
            type="search"
            placeholder="Search events, cities or associations"
          />
          <button className="btn" type="submit">
            Search
          </button>
        </Form>
        {quickLinks.length ? (
          <div className="quick">
            {quickLinks.map((q) => (
              <Link key={q.path + q.label} className="chip" href={q.path}>
                {q.label}
              </Link>
            ))}
          </div>
        ) : null}
      </div>
      {hero ? (
        <div className="feature">
          {hero.badge ? <span className="flabel">{hero.badge}</span> : null}
          <Link
            className="poster-link"
            href={routes.event(hero.event.slug)}
            aria-label={hero.event.name}
          >
            <Poster event={hero.event} name />
          </Link>
          <div className="fmeta">
            <Link href={routes.event(hero.event.slug)}>{hero.event.name}</Link>
            <p>
              {range(hero.event)}, {place(hero.event)}
            </p>
          </div>
        </div>
      ) : null}
    </section>
  )
}
