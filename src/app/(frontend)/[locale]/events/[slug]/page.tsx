import type { Metadata } from 'next'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'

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
import {
  daysUntil,
  isDated,
  isHappeningNow,
  longRange,
  monthIndex,
  monthShort,
  shortRange,
  whenText,
} from '@/lib/dates'
import { isPartner, place, shortName } from '@/lib/format'
import { hasContent, joinParts } from '@/lib/hasContent'
import { isLocale, langOf } from '@/lib/locales'
import { routesFor } from '@/lib/routes'
import { slugParams } from '@/lib/static-params'
import { redirectOrNotFound } from '@/lib/redirects'
import { resolveSeo } from '@/lib/seo'
import { pageKey } from '@/lib/indexable'
import { JsonLd, eventJsonLd, videosJsonLd } from '@/components/JsonLd'
import { siteLocale } from '@/lib/site-locale'
import { siteUrl } from '@/lib/site-url'

export const revalidate = 3600
// Events published in Payload render on first request, without a redeploy.
export const dynamicParams = true

type Props = { params: Promise<{ locale: string; slug: string }> }

export async function generateStaticParams({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) return []
  return slugParams(await getEventSlugs(params.locale))
}

function summary(text: string, max = 160): string {
  if (text.length <= max) return text
  return text.slice(0, max - 1).replace(/\s+\S*$/, '') + '…'
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await siteLocale(params)
  const event = await getEventBySlug(locale, (await params).slug)
  if (!event) return {}
  // The OG image comes from ./opengraph-image (uploaded image or the poster).
  return resolveSeo(event.seo, {
    locale,
    title: event.name,
    description: summary(event.about),
    path: routesFor(locale).event(event.slug),
    key: pageKey.doc('events', event.id),
    fileImage: true,
    type: 'article',
  })
}

/**
 * Event detail (design `renderEvent`), plus the media partner hub for partner events.
 * Sections can be switched off per country ("Show on" on the event).
 */
export default async function EventPage({ params }: Props) {
  const locale = await siteLocale(params)
  const { slug } = await params
  const routes = routesFor(locale)
  const event = await getEventBySlug(locale, slug)
  if (!event) return redirectOrNotFound(routes.event(slug), locale)
  const [related, guides, going, site, t] = await Promise.all([
    getRelatedEvents(locale, event, 6),
    getGuidesForEvent(locale, event.id),
    getGoingSummary(event.id),
    getSiteSettings(locale),
    getTranslations({ locale, namespace: 'eventPage' }),
  ])
  const lang = langOf(locale)
  const show = event.showOn
  const dated = isDated(event) ? event : null
  const status = dated ? daysUntil(dated) : null
  const partner = isPartner(event)
  // "At a glance" rows with a value; "Date status" always has one.
  const glance = (
    [
      [t('glance.eventType'), event.format],
      [t('glance.tradeFocus'), event.tradeFocus],
      [t('glance.exhibitFloor'), event.exhibitFloor],
      [t('glance.laborModel'), event.laborModel],
      [
        t('glance.dateStatus'),
        !dated
          ? t('glance.toBeAnnounced')
          : event.datesConfirmed
            ? t('glance.confirmed')
            : t('glance.toConfirm'),
      ],
      [t('glance.mediaPartner'), partner ? 'Construction Owners' : ''],
    ] as const
  ).filter(([, value]) => hasContent(value))
  const videos = show.videos ? event.videos : []
  const gallery = show.gallery ? event.gallery : []
  const news = show.news ? event.news : []
  const featuredIn = guides.length > 0 || Boolean(event.region?.available)

  const base = siteUrl()
  const videoLd = videosJsonLd({ ...event, videos }, base)
  // No Event data for search engines until the dates are announced.
  const eventLd = eventJsonLd(
    event,
    base,
    `${base}${routes.event(event.slug)}/opengraph-image`,
    locale,
  )
  return (
    <div className="wrap">
      {eventLd ? <JsonLd data={eventLd} /> : null}
      {videoLd ? <JsonLd data={videoLd} /> : null}
      <div className="ev-grid">
        <aside className="ev-side">
          <Poster event={event} badge={partner ? 'mp' : null} />
          <WhoGoing eventId={event.id} summary={going} expected={event.expectedAttendance} />
          {show.banner && <BannerSpot shape="narrow" locale={locale} />}
        </aside>
        <article className="ev-main" id="ev-top">
          <Breadcrumbs crumbs={getBreadcrumbs('event', event, locale)} />
          <div className="ev-tags">
            <EventChips event={event} allSegments />
          </div>
          <h1 className="display">{event.name}</h1>
          <div className="facts">
            {dated && status ? (
              <div className="fact">
                <span className="ic">
                  <span>
                    <small>{monthShort(monthIndex(dated.startDate), lang)}</small>
                    <b>{Number(dated.startDate.slice(8, 10))}</b>
                  </span>
                </span>
                <div>
                  <b>{longRange(dated, lang, t('to'))}</b>
                  <span>{t(`status.${status.key}`, { days: status.days })}</span>
                </div>
              </div>
            ) : (
              <div className="fact">
                <span className="ic">
                  <UiIcon name="cal" />
                </span>
                <div>
                  <b>{t('datesTba')}</b>
                  {/* The timing note, e.g. "Spring 2027", only while there are no dates. */}
                  <span>{event.timingNote ?? t('checkBackSoon')}</span>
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
                  <span>{t('organizer')}</span>
                </div>
              </div>
            </Section>
          </div>
          {partner ? (
            <>
              <PartnerBanner shortName={shortName(event)} />
              {show.hubTiles && (
                <HubNav
                  counts={{ news: news.length, videos: videos.length, photos: gallery.length }}
                />
              )}
            </>
          ) : null}
          <RsvpBox event={event} />
          <AlertBox eventId={event.id} partner={partner} />
          <Section show={hasContent(event.about)}>
            <div className="ev-sec">
              <h2>{t('about')}</h2>
              <p>{event.about}</p>
            </div>
          </Section>
          {partner ? (
            <>
              <NewsFeed news={news} live={dated ? isHappeningNow(dated) : false} />
              <MediaHub
                eventKey={event.slug}
                eventName={event.name}
                videos={videos}
                gallery={gallery}
                galleryRatio={site.galleryAspectRatio}
                galleryPaging={{ initial: site.galleryInitialCount, batch: site.galleryBatchSize }}
              />
            </>
          ) : null}
          <Section show={hasContent(event.audience)}>
            <div className="ev-sec">
              <h2>{t('whoYoullMeet')}</h2>
              <p>{event.audience.replace(/\.?$/, '.')}</p>
            </div>
          </Section>
          <div className="ev-sec">
            <h2>{t('atAGlance')}</h2>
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
          <Section show={featuredIn}>
            <div className="ev-sec">
              <h2>{t('featuredIn')}</h2>
              <div className="ev-tags">
                {guides.map((g) => (
                  <Chip key={g.id} href={routes.guide(g.slug)}>
                    {g.tag}
                  </Chip>
                ))}
                {event.region?.available && (
                  <Chip href={routes.region(event.region.slug)}>
                    {t('eventsIn', { place: event.region.name })}
                  </Chip>
                )}
              </div>
            </div>
          </Section>
          {show.related && related.length ? (
            <div className="ev-sec">
              <h2>{t('moreEvents', { segment: event.segment.label.toLowerCase() })}</h2>
              <div className="more">
                {related.map((r) => (
                  <Link key={r.id} href={routes.event(r.slug)}>
                    <Poster event={r} variant="tile" badge={isPartner(r) ? 'mp' : null} />
                    <b>{r.name}</b>
                    <small>
                      {joinParts([
                        whenText(r, (d) => shortRange(d, lang)),
                        r.city?.name ?? r.region?.name,
                      ])}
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
