import Link from 'next/link'

import { GoingButton } from '@/components/GoingButton'
import { UiIcon } from '@/components/icons'
import { Poster } from '@/components/Poster'
import { shortRange } from '@/lib/dates'
import { place, plural } from '@/lib/format'
import { routes } from '@/lib/routes'
import type { Event } from '@/lib/types'
import { cn } from '@/lib/utils'

/** "Featured events" (reference `featuredHTML`): one card per media partner event. */
export function FeaturedEvents({ events }: { events: Event[] }) {
  if (!events.length) return null
  return (
    <section className="feat-wrap" aria-labelledby="feat-h">
      <div className="wrap">
        <div className="sec-h">
          <div>
            <span className="kicker">
              <UiIcon name="star" />
              Featured events
            </span>
            <h2
              id="feat-h"
              className="display"
              style={{ fontSize: 'clamp(26px,3.4vw,36px)', marginTop: 8 }}
            >
              See what’s happening at these events
            </h2>
            <p>
              Our team is on the floor at these events with news, on-site interviews and photos.
            </p>
          </div>
        </div>
        <div className={cn('feat-grid', events.length > 1 && 'multi')}>
          {events.map((e) => (
            <FeaturedCard key={e.id} event={e} />
          ))}
        </div>
      </div>
    </section>
  )
}

function FeaturedCard({ event: e }: { event: Event }) {
  const href = routes.event(e.slug)
  const tiles = [
    {
      hash: 'hub-news',
      icon: 'news',
      title: 'News feed',
      sub: plural(e.news.length, 'story', 'stories'),
    },
    {
      hash: 'hub-floor',
      icon: 'video',
      title: 'From the event floor',
      sub: plural(e.videos.length, 'interview'),
    },
    {
      hash: 'hub-gallery',
      icon: 'photo',
      title: 'Media gallery',
      sub: plural(e.gallery.length, 'photo'),
    },
  ] as const
  return (
    <article className="feat-card">
      <Link href={href} aria-label={e.name}>
        <Poster event={e} badge="mp" />
      </Link>
      <div className="feat-body">
        <span className="kicker">
          <UiIcon name="mic" />
          Official media partner
        </span>
        <h3 className="display">
          <Link href={href} style={{ textDecoration: 'none' }}>
            {e.name}
          </Link>
        </h3>
        <div className="feat-meta">
          <span>
            <UiIcon name="cal" />
            {shortRange(e)}, {e.startDate.slice(0, 4)}
          </span>
          <span>
            <UiIcon name="pin" />
            {place(e)}
          </span>
          <span>
            <UiIcon name="org" />
            {e.organizer}
          </span>
        </div>
        <p className="ab">{e.hubBlurb || e.about}</p>
        <div className="hub-tiles">
          {tiles.map((t) => (
            <Link key={t.hash} className="hub-tile" href={`${href}#${t.hash}`}>
              <span className="ic">
                <UiIcon name={t.icon} />
              </span>
              <span>
                <b>{t.title}</b>
                <small>{t.sub}</small>
              </span>
            </Link>
          ))}
        </div>
        <div className="feat-actions">
          <Link className="btn pri" href={href}>
            Open the event hub
          </Link>
          <GoingButton eventId={e.id} eventName={e.name} small={false} idleVariant="sec" />
        </div>
      </div>
    </article>
  )
}
