/**
 * "Featured events" (design `featuredHTML`): events with "Featured on homepage"
 * ticked. Media partner cards show the hub blurb and News / Interviews / Photos
 * tiles; other events show their about text and a "View event" button.
 * One card is full width; two or more sit in two columns (`.feat-grid.multi`).
 */
import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { GoingButton } from '@/components/GoingButton'
import { UiIcon } from '@/components/icons'
import { Poster } from '@/components/Poster'
import { shortRange } from '@/lib/dates'
import { isPartner, place } from '@/lib/format'
import { useLang, useRoutes } from '@/lib/use-routes'
import type { Event, HomeData } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Section } from '@/components/Section'
import { hasContent } from '@/lib/hasContent'

function FeaturedCard({ event: e }: { event: Event }) {
  const t = useTranslations('featured')
  const routes = useRoutes()
  const lang = useLang()
  const href = routes.event(e.slug)
  const partner = isPartner(e)
  const blurb = (partner && e.hubBlurb) || e.about
  const tiles = partner
    ? [
        {
          id: 'hub-news',
          icon: 'news' as const,
          label: t('newsTile'),
          n: e.news.length,
          count: t('stories', { count: e.news.length }),
        },
        {
          id: 'hub-floor',
          icon: 'video' as const,
          label: t('floorTile'),
          n: e.videos.length,
          count: t('interviews', { count: e.videos.length }),
        },
        {
          id: 'hub-gallery',
          icon: 'photo' as const,
          label: t('galleryTile'),
          n: e.gallery.length,
          count: t('photos', { count: e.gallery.length }),
        },
      ].filter((tile) => tile.n > 0)
    : []
  return (
    <article className="feat-card">
      <Link href={href} aria-label={e.name}>
        <Poster event={e} badge={partner ? 'mp' : null} />
      </Link>
      <div className="feat-body">
        <span className="kicker">
          <UiIcon name={partner ? 'mic' : 'star'} />
          {partner ? t('partnerKicker') : t('featuredKicker')}
        </span>
        <h3 className="display">
          <Link href={href} style={{ textDecoration: 'none' }}>
            {e.name}
          </Link>
        </h3>
        <div className="feat-meta">
          <span>
            <UiIcon name="cal" />
            {shortRange(e, lang)}, {e.startDate.slice(0, 4)}
          </span>
          <span>
            <UiIcon name="pin" />
            {place(e)}
          </span>
          <Section show={hasContent(e.organizer)}>
            <span>
              <UiIcon name="org" />
              {e.organizer}
            </span>
          </Section>
        </div>
        <Section show={hasContent(blurb)}>
          <p className="ab">{blurb}</p>
        </Section>
        {/* Only the hub sections that have something in them (as on the event page). */}
        {tiles.length ? (
          <div className="hub-tiles">
            {tiles.map((tile) => (
              <Link key={tile.id} className="hub-tile" href={`${href}#${tile.id}`}>
                <span className="ic">
                  <UiIcon name={tile.icon} />
                </span>
                <span>
                  <b>{tile.label}</b>
                  <small>{tile.count}</small>
                </span>
              </Link>
            ))}
          </div>
        ) : null}
        <div className="feat-actions">
          <Link className="btn pri" href={href}>
            {partner ? t('openHub') : t('viewEvent')}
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
  const subtitle = events.some(isPartner) ? copy.partnerSubtitle : copy.subtitle
  return (
    <section className="feat-wrap" aria-labelledby="feat-h">
      <div className="wrap">
        <div className="sec-h">
          <div>
            <Section show={hasContent(copy.kicker)}>
              <span className="kicker">
                <UiIcon name="star" />
                {copy.kicker}
              </span>
            </Section>
            <h2
              id="feat-h"
              className="display"
              style={{ fontSize: 'clamp(26px,3.4vw,36px)', marginTop: 8 }}
            >
              {copy.title}
            </h2>
            <Section show={hasContent(subtitle)}>
              <p>{subtitle}</p>
            </Section>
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
