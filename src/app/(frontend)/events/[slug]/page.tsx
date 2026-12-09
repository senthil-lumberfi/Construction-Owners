import type { Metadata } from 'next'
import Link from 'next/link'

import { BannerSpot } from '@/components/banners/BannerSpot'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { getBreadcrumbs } from '@/lib/breadcrumbs'
import { Chip, EventChips } from '@/components/Chip'
import { AlertBox } from '@/components/event/AlertBox'
import { HubNav } from '@/components/event/HubNav'
import { MediaHub } from '@/components/event/MediaHub'
import { NewsFeed, PartnerBanner } from '@/components/event/PartnerHub'
import { RsvpBox } from '@/components/event/RsvpBox'
import { WhoGoing } from '@/components/event/WhoGoing'
import { UiIcon } from '@/components/icons'
import { Poster } from '@/components/Poster'
import { Section } from '@/components/Section'
import {
  getEventBySlug,
  getEventSlugs,
  getGoingSummary,
  getGuidesForEvent,
  getRelatedEvents,
  getSiteSettings,
} from '@/lib/data'
import { MON } from '@/data/options'
import {
  DATES_TBA,
  daysUntil,
  isDated,
  isHappeningNow,
  longRange,
  monthIndex,
  whenText,
} from '@/lib/dates'
import { isPartner, place, shortName } from '@/lib/format'
import { hasContent, joinParts } from '@/lib/hasContent'
import { routes } from '@/lib/routes'
import { redirectOrNotFound } from '@/lib/redirects'
import { resolveSeo } from '@/lib/seo'
import { JsonLd, eventJsonLd, videosJsonLd } from '@/components/JsonLd'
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
  const [related, guides, going, site] = await Promise.all([
    getRelatedEvents(event, 6),
    getGuidesForEvent(event.id),
    getGoingSummary(event.id),
    getSiteSettings(),
  ])
  const dated = isDated(event) ? event : null
  const partner = isPartner(event)
  // "At a glance" rows with a value; "Date status" always has one.
  const glance = (
    [
      ['Event type', event.format],
      ['Trade focus', event.tradeFocus],
      ['Exhibit floor', event.exhibitFloor],
      ['Labor model', event.laborModel],
      [
        'Date status',
        !dated
          ? 'To be announced. Check with the organizer before booking travel.'
          : event.datesConfirmed
            ? 'Confirmed by the organizer'
            : 'Dates to confirm. Check with the organizer before booking travel.',
      ],
      ['Media partner', partner ? 'Construction Owners' : ''],
    ] as const
  ).filter(([, value]) => hasContent(value))

  const base = siteUrl()
  const videoLd = videosJsonLd(event, base)
  // No Event data for search engines until the dates are announced.
  const eventLd = eventJsonLd(event, base, `${base}/events/${event.slug}/opengraph-image`)
  return (
    <div className="wrap">
      {eventLd ? <JsonLd data={eventLd} /> : null}
      {videoLd ? <JsonLd data={videoLd} /> : null}
      <div className="ev-grid">
        <aside className="ev-side">
          <Poster event={event} badge={partner ? 'mp' : null} />
          <WhoGoing eventId={event.id} summary={going} expected={event.expectedAttendance} />
          <BannerSpot shape="narrow" />
        </aside>
        <article className="ev-main" id="ev-top">
          <Breadcrumbs crumbs={getBreadcrumbs('event', event)} />
          <div className="ev-tags">
            <EventChips event={event} allSegments />
          </div>
          <h1 className="display">{event.name}</h1>
          <div className="facts">
            {dated ? (
              <div className="fact">
                <span className="ic">
                  <span>
                    <small>{MON[monthIndex(dated.startDate)]}</small>
                    <b>{Number(dated.startDate.slice(8, 10))}</b>
                  </span>
                </span>
                <div>
                  <b>{longRange(dated)}</b>
                  <span>{daysUntil(dated)}</span>
                </div>
              </div>
            ) : (
              <div className="fact">
                <span className="ic">
                  <UiIcon name="cal" />
                </span>
                <div>
                  <b>{DATES_TBA}</b>
                  {/* The timing note, e.g. "Spring 2027", only while there are no dates. */}
                  <span>{event.timingNote ?? 'Check back soon'}</span>
                </div>
              </div>
            )}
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
                  <b>{place(event)}</b>
                )}
              </div>
            </div>
            <Section show={hasContent(event.organizer)}>
              <div className="fact">
                <span className="ic">
                  <UiIcon name="org" />
                </span>
                <div>
                  <b>{event.organizer}</b>
                  <span>Organizer</span>
                </div>
              </div>
            </Section>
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
          <Section show={hasContent(event.about)}>
            <div className="ev-sec">
              <h2>About the event</h2>
              <p>{event.about}</p>
            </div>
          </Section>
          {partner ? (
            <>
              <NewsFeed news={event.news} live={dated ? isHappeningNow(dated) : false} />
              <MediaHub
                eventKey={event.slug}
                eventName={event.name}
                videos={event.videos}
                gallery={event.gallery}
                galleryRatio={site.galleryAspectRatio}
                galleryPaging={{ initial: site.galleryInitialCount, batch: site.galleryBatchSize }}
              />
            </>
          ) : null}
          <Section show={hasContent(event.audience)}>
            <div className="ev-sec">
              <h2>Who you’ll meet</h2>
              <p>{event.audience.replace(/\.?$/, '.')}</p>
            </div>
          </Section>
          <div className="ev-sec">
            <h2>At a glance</h2>
            <table className="glance">
              <tbody>
                {glance.map(([label, value]) => (
                  <tr key={label}>
                    <td>{label}</td>
                    <td>{value}</td>
                  </tr>
                ))}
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
              {event.region ? (
                <Chip href={routes.region(event.region.slug)}>Events in {event.region.name}</Chip>
              ) : null}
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
                    <small>{joinParts([whenText(r), r.city?.name ?? r.region?.name])}</small>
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
