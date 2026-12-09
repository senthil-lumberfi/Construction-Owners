/**
 * Structured data (spec §8). `<` is escaped so content can't close the script tag.
 */
import { isDated } from '@/lib/dates'
import { fullPlace, hasPlace, place } from '@/lib/format'
import type { Event, GuideItem, SiteSettings } from '@/lib/types'
import { compact, hasContent } from '@/lib/hasContent'
import { langOf, type Locale } from '@/lib/locales'
import { routesFor } from '@/lib/routes'
import { autoThumbnails, parseVideoUrl } from '@/lib/video'

export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}

/** Organization plus the WebSite of `locale`'s site (its home and search address). */
export function siteJsonLd(site: SiteSettings, base: string, locale: Locale) {
  const routes = routesFor(locale)
  const home = routes.home() === '/' ? base : `${base}${routes.home()}`
  const logo = site.organization.logoPath.startsWith('http')
    ? site.organization.logoPath
    : `${base}${site.organization.logoPath}`
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': `${site.organization.url}#organization`,
      name: site.organization.name,
      url: site.organization.url,
      logo,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': `${home}/#website`,
      name: site.siteName,
      url: home,
      inLanguage: langOf(locale),
      publisher: { '@id': `${site.organization.url}#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${base}${routes.events()}?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    },
  ]
}

/**
 * Empty properties are left out (see `compact`). Null while the dates are to be
 * announced: an Event needs its dates.
 */
export function eventJsonLd(e: Event, base: string, ogImage: string, locale: Locale) {
  if (!isDated(e)) return null
  const known = hasPlace(e)
  return compact({
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: e.name,
    // The language of this site's page (en-US / en-CA).
    inLanguage: langOf(locale),
    description: e.about,
    startDate: e.startDate,
    // schema.org end dates are inclusive, so the last day itself.
    endDate: e.endDate,
    eventStatus:
      e.status === 'cancelled'
        ? 'https://schema.org/EventCancelled'
        : 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    // Only what's known: the city or state can still be to be announced.
    location:
      known || e.venue
        ? {
            '@type': 'Place',
            name: e.venue ?? place(e),
            address: known
              ? {
                  '@type': 'PostalAddress',
                  addressLocality: e.city?.name,
                  addressRegion: e.region?.code,
                  addressCountry: e.region?.country,
                  streetAddress: e.venue ? fullPlace(e) : null,
                }
              : null,
          }
        : null,
    // Without a name, an organizer would only be a bare type.
    organizer: hasContent(e.organizer)
      ? { '@type': 'Organization', name: e.organizer, url: e.websiteUrl }
      : null,
    url: `${base}${routesFor(locale).event(e.slug)}`,
    image: [e.image?.url ?? ogImage],
  })
}

/**
 * One VideoObject per playable video (media hub). Only what we know: name,
 * thumbnail and player address. There's no upload date in the CMS, so it's left
 * out rather than guessed. Null when the event has no videos.
 */
export function videosJsonLd(e: Event, base: string) {
  const abs = (url: string) => (url.startsWith('/') ? `${base}${url}` : url)
  const items = e.videos.flatMap((v) => {
    const p = parseVideoUrl(v.embedUrl)
    if (!p) return []
    const thumb = v.thumbnail?.url ?? autoThumbnails(p).at(-1) ?? null
    const player =
      p.provider === 'youtube'
        ? { embedUrl: `https://www.youtube.com/embed/${p.id}` }
        : p.provider === 'vimeo'
          ? { embedUrl: `https://player.vimeo.com/video/${p.id}` }
          : { contentUrl: abs(p.id) }
    return [
      compact({
        '@type': 'VideoObject',
        name: v.title,
        thumbnailUrl: thumb ? abs(thumb) : null,
        ...player,
      }),
    ]
  })
  return items.length ? { '@context': 'https://schema.org', '@graph': items } : null
}

export function itemListJsonLd(
  name: string,
  path: string,
  items: GuideItem[],
  base: string,
  locale: Locale,
) {
  const routes = routesFor(locale)
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    url: `${base}${path}`,
    itemListOrder: 'https://schema.org/ItemListOrderAscending',
    numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${base}${routes.event(it.event.slug)}`,
      name: it.event.name,
    })),
  }
}
