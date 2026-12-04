/**
 * Structured data (spec §8). `<` is escaped so content can't close the script tag.
 */
import { fullPlace } from '@/lib/format'
import type { Event, GuideItem, SiteSettings } from '@/lib/types'
import { compact, hasContent } from '@/lib/hasContent'

export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}

export function siteJsonLd(site: SiteSettings, base: string) {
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
      '@id': `${base}/#website`,
      name: site.siteName,
      url: base,
      publisher: { '@id': `${site.organization.url}#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: `${base}/events?q={search_term_string}` },
        'query-input': 'required name=search_term_string',
      },
    },
  ]
}

/** Empty properties are left out (see `compact`). */
export function eventJsonLd(e: Event, base: string, ogImage: string) {
  return compact({
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: e.name,
    description: e.about,
    startDate: e.startDate,
    // schema.org end dates are inclusive, so the last day itself.
    endDate: e.endDate,
    eventStatus:
      e.status === 'cancelled'
        ? 'https://schema.org/EventCancelled'
        : 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: {
      '@type': 'Place',
      name: e.venue ?? `${e.city.name}, ${e.region.code}`,
      address: {
        '@type': 'PostalAddress',
        addressLocality: e.city.name,
        addressRegion: e.region.code,
        addressCountry: e.region.country,
        streetAddress: e.venue ? fullPlace(e) : null,
      },
    },
    // Without a name, an organizer would only be a bare type.
    organizer: hasContent(e.organizer)
      ? { '@type': 'Organization', name: e.organizer, url: e.websiteUrl }
      : null,
    url: `${base}/events/${e.slug}`,
    image: [e.image?.url ?? ogImage],
  })
}

export function itemListJsonLd(name: string, path: string, items: GuideItem[], base: string) {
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
      url: `${base}/events/${it.event.slug}`,
      name: it.event.name,
    })),
  }
}

export function breadcrumbJsonLd(trail: { name: string; path?: string }[], base: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      ...(c.path ? { item: `${base}${c.path}` } : {}),
    })),
  }
}
