import type { Metadata } from 'next'
import Link from 'next/link'

import { Breadcrumbs } from '@/components/Breadcrumbs'
import { Chip, EventChips } from '@/components/Chip'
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
  getSiteSettings,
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

/** Event detail (design `renderEvent`), plus the media partner hub for partner events. */
export default async function EventPage({ params }: Props) {
  const { slug } = await params
  const event = await getEventBySlug(slug)
  if (!event) return redirectOrNotFound(routes.event(slug))
  const [related, guides, sponsor, going, site] = await Promise.all([
    getRelatedEvents(event, 6),
    getGuidesForEvent(event.id),
    getSponsor('event-sidebar'),
    getGoingSummary(event.id),
    getSiteSettings(),
  ])
  const startDay = Number(event.startDate.slice(8, 10))
  const partner = isPartner(event)

  const base = siteUrl()
  return (
    <div className="wrap">
      <JsonLd data={eventJsonLd(event, base, `${base}/events/${event.slug}/opengraph-image`)} />
      <div className="ev-grid">
        <aside className="ev-side">
          <Poster event={event} badge={partner ? 'mp' : null} />
          <WhoGoing eventId={event.id} summary={going} expected={event.expectedAttendance} />
          <SponsoredAd sponsor={sponsor} side />
        </aside>
        <article className="ev-main" id="ev-top">
          <Breadcrumbs
            items={[{ label: event.segment.label, href: routes.segment(event.segment.slug) }]}
          />
          <div className="ev-tags">
            <EventChips event={event} />
          </div>
          <h1 className="display">{event.name}</h1>
          <div className="facts">
            <div className="fact">
              <span className="ic">
                <span>
                  <small>{MON[monthIndex(event.startDate)]}</small>
                  <b>{startDay}</b>
                </span>
              </span>
              <div>
                <b>{longRange(event)}</b>
                <span>{daysUntil(event)}</span>
              </div>
            </div>
            <div className="fact">
              <span className="ic">
                <UiIcon name="pin" />
              </span>
              <div>
                {event.venue ? (
                  <>
                    <b>{event.venue}</b>
                    <span>{place(event)}</span>
                  </>
                ) : (
                  <>
                    <b>{place(event)}</b>
                    <span>Venue to be announced</span>
                  </>
                )}
              </div>
            </div>
            <div className="fact">
              <span className="ic">
                <UiIcon name="org" />
              </span>
              <div>
                <b>{event.organizer}</b>
                <span>Organizer</span>
              </div>
            </div>
          </div>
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
          <AlertBox eventId={event.id} partner={partner} />
          <div className="ev-sec">
            <h2>About the event</h2>
            <p>{event.about}</p>
          </div>
          {partner ? (
            <>
              <NewsFeed news={event.news} live={isHappeningNow(event)} />
              <MediaHub
                eventKey={event.slug}
                eventName={event.name}
                shortName={shortName(event)}
                videos={event.videos}
                gallery={event.gallery}
                galleryRatio={site.galleryAspectRatio}
                galleryPaging={{ initial: site.galleryInitialCount, batch: site.galleryBatchSize }}
              />
            </>
          ) : null}
          <div className="ev-sec">
            <h2>Who you’ll meet</h2>
            <p>{event.audience}.</p>
          </div>
          <div className="ev-sec">
            <h2>At a glance</h2>
            <table className="glance">
              <tbody>
                <tr>
                  <td>Format</td>
                  <td>{event.format}</td>
                </tr>
                <tr>
                  <td>Trade focus</td>
                  <td>{event.tradeFocus}</td>
                </tr>
                <tr>
                  <td>Exhibit floor</td>
                  <td>{event.exhibitFloor}</td>
                </tr>
                <tr>
                  <td>Labor model</td>
                  <td>{event.laborModel}</td>
                </tr>
                <tr>
                  <td>Date status</td>
                  <td>
                    {event.datesConfirmed
                      ? 'Confirmed by the organizer'
                      : 'Dates to confirm. Check with the organizer before booking travel.'}
                  </td>
                </tr>
                {partner ? (
                  <tr>
                    <td>Media partner</td>
                    <td>Construction Owners</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <div className="ev-sec">
            <h2>Featured in</h2>
            <div className="ev-tags">
              {guides.map((g) => (
                <Chip key={g.id} href={routes.guide(g.slug)}>
                  {g.tag}
                </Chip>
              ))}
              <Chip href={routes.region(event.region.slug)}>Events in {event.region.name}</Chip>
            </div>
          </div>
          {related.length ? (
            <div className="ev-sec">
              <h2>More {event.segment.label.toLowerCase()} events</h2>
              <div className="more">
                {related.map((r) => (
                  <Link key={r.id} href={routes.event(r.slug)}>
                    <Poster event={r} variant="tile" badge={isPartner(r) ? 'mp' : null} />
                    <b>{r.name}</b>
                    <small>
                      {shortRange(r)}, {r.city.name}
                    </small>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </article>
      </div>
    </div>
  )
}
