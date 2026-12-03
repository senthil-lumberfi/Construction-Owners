/**
 * "Featured events" (design `featuredHTML`): events with "Featured on homepage"
 * ticked. Media partner cards show the hub blurb and News / Interviews / Photos
 * tiles; other events show their about text and a "View event" button.
 * One card is full width; two or more sit in two columns (`.feat-grid.multi`).
 */
import Link from 'next/link'

import { GoingButton } from '@/components/GoingButton'
import { UiIcon } from '@/components/icons'
import { Poster } from '@/components/Poster'
import { shortRange } from '@/lib/dates'
import { isPartner, place } from '@/lib/format'
import { routes } from '@/lib/routes'
import type { Event, HomeData } from '@/lib/types'
import { cn } from '@/lib/utils'

const n = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`

function FeaturedCard({ event: e }: { event: Event }) {
  const href = routes.event(e.slug)
  const partner = isPartner(e)
  return (
    <article className="feat-card">
      <Link href={href} aria-label={e.name}>
        <Poster event={e} badge={partner ? 'mp' : null} />
      </Link>
      <div className="feat-body">
        <span className="kicker">
          <UiIcon name={partner ? 'mic' : 'star'} />
          {partner ? 'Official media partner' : 'Featured event'}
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
        <p className="ab">{(partner && e.hubBlurb) || e.about}</p>
        {partner ? (
          <div className="hub-tiles">
            <Link className="hub-tile" href={`${href}#hub-news`}>
              <span className="ic">
                <UiIcon name="news" />
              </span>
              <span>
                <b>News feed</b>
                <small>{n(e.news.length, 'story', 'stories')}</small>
              </span>
            </Link>
            <Link className="hub-tile" href={`${href}#hub-floor`}>
              <span className="ic">
                <UiIcon name="video" />
              </span>
              <span>
                <b>From the event floor</b>
                <small>{n(e.videos.length, 'interview')}</small>
              </span>
            </Link>
            <Link className="hub-tile" href={`${href}#hub-gallery`}>
              <span className="ic">
                <UiIcon name="photo" />
              </span>
              <span>
                <b>Media gallery</b>
                <small>{n(e.gallery.length, 'photo')}</small>
              </span>
            </Link>
          </div>
        ) : null}
        <div className="feat-actions">
          <Link className="btn pri" href={href}>
            {partner ? 'Open the event hub' : 'View event'}
          </Link>
          <GoingButton eventId={e.id} eventName={e.name} small={false} secondary />
        </div>
      </div>
    </article>
  )
}

export function FeaturedEvents({
  events,
  copy,
}: {
  events: Event[]
  copy: HomeData['copy']['featured']
}) {
  if (!events.length) return null
  return (
    <section className="feat-wrap" aria-labelledby="feat-h">
      <div className="wrap">
        <div className="sec-h">
          <div>
            <span className="kicker">
              <UiIcon name="star" />
              {copy.kicker}
            </span>
            <h2
              id="feat-h"
              className="display"
              style={{ fontSize: 'clamp(26px,3.4vw,36px)', marginTop: 8 }}
            >
              {copy.title}
            </h2>
            <p>{events.some(isPartner) ? copy.partnerSubtitle : copy.subtitle}</p>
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
