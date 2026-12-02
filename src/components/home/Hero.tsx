import Form from 'next/form'
import Link from 'next/link'

import { Poster } from '@/components/Poster'
import { shortRange } from '@/lib/dates'
import { place } from '@/lib/format'
import { routes } from '@/lib/routes'
import type { HomeData } from '@/lib/types'

/** Home hero (reference `.hero`): H1, live count, search, quick links, hero card. */
export function Hero({
  eventCount,
  hero,
  quickLinks,
}: Pick<HomeData, 'eventCount' | 'hero' | 'quickLinks'>) {
  return (
    <section className="hero">
      <div className="wrap">
        <div>
          <h1 className="display">Find the construction events worth the trip</h1>
          <p className="lede">
            {eventCount} trade shows, conventions and association meetings across the US and Canada
            in 2027, picked for the people who run construction companies.
          </p>
          {/* Plain GET form: works without JS; next/form makes it a client navigation. */}
          <Form className="search" role="search" action="/events">
            <label className="sr" htmlFor="hq">
              Search events
            </label>
            <input
              id="hq"
              name="q"
              placeholder="Search events, cities or associations"
              autoComplete="off"
            />
            <button type="submit" className="btn pri">
              Search
            </button>
          </Form>
          {quickLinks.length ? (
            <div className="quick">
              {quickLinks.map((q) => (
                <Link key={q.path + q.label} href={q.path}>
                  {q.label}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
        {hero ? (
          <Link className="hero-card" href={routes.event(hero.event.slug)}>
            <Poster event={hero.event} badge={hero.badge || null} />
            <h3>{hero.event.name}</h3>
            <p>
              {shortRange(hero.event)}, {hero.event.startDate.slice(0, 4)}, {place(hero.event)}
            </p>
          </Link>
        ) : null}
      </div>
    </section>
  )
}
