import type { Metadata } from 'next'
import Link from 'next/link'

import { Breadcrumbs } from '@/components/Breadcrumbs'
import { Chip, SegmentTag, Tag } from '@/components/Chip'
import { AlertBox } from '@/components/event/AlertBox'
import { HubNav } from '@/components/event/HubNav'
import { MediaHub } from '@/components/event/MediaHub'
import { NewsFeed, PartnerBanner } from '@/components/event/PartnerHub'
import { RsvpBox } from '@/components/event/RsvpBox'
import { WhoGoing } from '@/components/event/WhoGoing'
import { UiIcon } from '@/components/icons'
import { Poster } from '@/components/Poster'
import { SponsoredAd } from '@/components/SponsoredAd'
import {
  getEventBySlug,
  getEventSlugs,
  getGoingSummary,
  getGuidesForEvent,
  getRelatedEvents,
  getSponsor,
} from '@/lib/data'
import { MON } from '@/data/options'
import { daysUntil, isHappeningNow, longRange, monthIndex, shortRange } from '@/lib/dates'
import { isPartner, place, shortName } from '@/lib/format'
import { routes } from '@/lib/routes'
import { redirectOrNotFound } from '@/lib/redirects'
import { resolveSeo } from '@/lib/seo'
import { JsonLd, eventJsonLd } from '@/components/JsonLd'
import { siteUrl } from '@/lib/site-url'

export const revalidate = 3600
// Events published in Payload render on first request, without a redeploy.
export const dynamicParams = true

type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return (await getEventSlugs()).map((slug) => ({ slug }))
}

function summary(text: string, max = 160): string {
  if (text.length <= max) return text
  return text.slice(0, max - 1).replace(/\s+\S*$/, '') + '…'
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getEventBySlug((await params).slug)
  if (!event) return {}
  // The OG image comes from ./opengraph-image (uploaded image or the poster).
  return resolveSeo(event.seo, {
    title: event.name,
    description: summary(event.about),
    path: routes.event(event.slug),
    type: 'article',
  })
}

/** Event detail (live site `renderEvent`). */
export default async function EventPage({ params }: Props) {
  const { slug } = await params
  const event = await getEventBySlug(slug)
  if (!event) return redirectOrNotFound(routes.event(slug))
  const [related, guides, sponsor, going] = await Promise.all([
    getRelatedEvents(event, 4),
    getGuidesForEvent(event.id),
    getSponsor('event-sidebar'),
    getGoingSummary(event.id),
  ])
  const startDay = Number(event.startDate.slice(8, 10))
  // Media partner hub: only for partner events; otherwise the page matches the live site.
  const partner = isPartner(event)

  const base = siteUrl()
  return (
    <div className="wrap">
      <JsonLd data={eventJsonLd(event, base, `${base}/events/${event.slug}/opengraph-image`)} />
      <div className="detail">
        <div className="left">
          <Poster event={event} name />
          <WhoGoing eventId={event.id} summary={going} expected={event.expectedAttendance} />
          <SponsoredAd sponsor={sponsor} stack />
        </div>
        <article id="ev-top">
          <Breadcrumbs
            items={[{ label: event.segment.label, href: routes.segment(event.segment.slug) }]}
          />
          <div className="tags">
            <SegmentTag segment={event.segment} />
            <Tag>{event.format}</Tag>
            {event.partnerType === 'partner' ? (
              <Tag className="co">Construction Owners media partner</Tag>
            ) : null}
          </div>
          <h1>{event.name}</h1>
          <div className="info">
            <div className="row">
              <div className="ib">
                <small>{MON[monthIndex(event.startDate)]}</small>
                <b>{startDay}</b>
              </div>
              <div>
                <strong>{longRange(event)}</strong>
                <span>{daysUntil(event)}</span>
              </div>
            </div>
            <div className="row">
              <div className="ib">
                <UiIcon name="pin" />
              </div>
              <div>
                {event.venue ? (
                  <>
                    <strong>{event.venue}</strong>
                    <span>{place(event)}</span>
                  </>
                ) : (
                  <>
                    <strong>{place(event)}</strong>
                    <span>Venue to be announced</span>
                  </>
                )}
              </div>
            </div>
            <div className="row">
              <div className="ib">
                <UiIcon name="org" />
              </div>
              <div>
                <strong>{event.organizer}</strong>
                <span>Organizer</span>
              </div>
            </div>
          </div>
          {event.datesConfirmed ? null : (
            <p className="notice">
              These dates come from a third-party listing. Confirm with the organizer before you
              book travel.
            </p>
          )}
          {partner ? (
            <>
              <PartnerBanner shortName={shortName(event)} />
              <HubNav
                counts={{
                  news: event.news.length,
                  videos: event.videos.length,
                  photos: event.gallery.length,
                }}
              />
            </>
          ) : null}
          <RsvpBox event={event} />
          <AlertBox eventId={event.id} eventName={event.name} partner={partner} />
          <h2>About the event</h2>
          <p className="about">{event.about}</p>
          {partner ? (
            <>
              <NewsFeed news={event.news} live={isHappeningNow(event)} />
              <MediaHub
                eventKey={event.slug}
                eventName={event.name}
                shortName={shortName(event)}
                videos={event.videos}
                gallery={event.gallery}
              />
            </>
          ) : null}
          <h2>Who you’ll meet</h2>
          <p className="about">{event.audience}.</p>
          <h2>At a glance</h2>
          <dl className="facts">
            <dt>Format</dt>
            <dd>{event.format}</dd>
            <dt>Trade focus</dt>
            <dd>{event.tradeFocus}</dd>
            <dt>Exhibit floor</dt>
            <dd>{event.exhibitFloor}</dd>
            {event.laborModel !== 'n/a' ? (
              <>
                <dt>Labor model</dt>
                <dd>{event.laborModel}</dd>
              </>
            ) : null}
            <dt>Date status</dt>
            <dd>
              {event.datesConfirmed
                ? 'Confirmed by the organizer'
                : 'To confirm with the organizer'}
            </dd>
            {partner ? (
              <>
                <dt>Media partner</dt>
                <dd>Construction Owners</dd>
              </>
            ) : null}
          </dl>
          <h2>Featured in</h2>
          <div className="related">
            {guides.map((g) => (
              <Chip key={g.id} href={routes.guide(g.slug)}>
                {g.tag}
              </Chip>
            ))}
            <Chip href={routes.region(event.region.slug)}>Events in {event.region.name}</Chip>
          </div>
          {related.length ? (
            <>
              <h2>More {event.segment.label.toLowerCase()} events</h2>
              <div className="rel">
                {related.map((r) => (
                  <Link key={r.id} href={routes.event(r.slug)}>
                    <Poster event={r} city={false} />
                    <b>{r.name}</b>
                    <span>
                      {shortRange(r)}, {r.city.name}
                    </span>
                  </Link>
                ))}
              </div>
            </>
          ) : null}
        </article>
      </div>
    </div>
  )
}
