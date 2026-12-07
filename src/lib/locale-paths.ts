/**
 * Public address of a document in each locale, e.g. /events/x (US) and
 * /ca/events/x (Canada). Client-safe.
 *
 * The Canada site uses the same path words except "provinces" for regions
 * (agreed in Phase 2; the routing itself is in src/i18n/routing.ts).
 */
import { DEFAULT_LOCALE, prefixOf, type Locale } from './locales.ts'

export type DocKind = 'events' | 'segments' | 'regions' | 'cities' | 'guides'

export const PATH_SEGMENTS: Record<Locale, Record<DocKind, string>> = {
  us: {
    events: 'events',
    segments: 'segments',
    regions: 'states',
    cities: 'cities',
    guides: 'guides',
  },
  ca: {
    events: 'events',
    segments: 'segments',
    regions: 'provinces',
    cities: 'cities',
    guides: 'guides',
  },
}

export function docPath(kind: DocKind, slug: string, locale: Locale = DEFAULT_LOCALE): string {
  return `${prefixOf(locale)}/${PATH_SEGMENTS[locale][kind]}/${slug}`
}

/**
 * A site path written for the US site (e.g. an editor's quick link "/states/texas")
 * as the same page on `locale`'s site ("/ca/provinces/texas"). External links,
 * anchors and paths outside the site pages (/api/…) are returned unchanged.
 */
export function localizePath(path: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE || !path.startsWith('/') || path.startsWith('//')) return path
  if (/^\/(api|admin)(\/|$)/.test(path)) return path
  const prefix = prefixOf(locale)
  if (path === prefix || path.startsWith(`${prefix}/`) || path.startsWith(`${prefix}?`)) return path
  const [, first = '', rest = ''] = path.match(/^\/([^/?#]*)(.*)$/) ?? []
  const us = PATH_SEGMENTS[DEFAULT_LOCALE]
  const kind = (Object.keys(us) as DocKind[]).find((k) => us[k] === first)
  const segment = kind ? PATH_SEGMENTS[locale][kind] : first
  return segment ? `${prefix}/${segment}${rest}` : `${prefix}${rest}` || prefix
}

/**
 * The reverse of localizePath: which site a public path belongs to, and the same
 * page's US-site path ("/ca/provinces/ontario" → { locale: 'ca', path: "/states/ontario" }).
 */
export function splitSitePath(path: string): { locale: Locale; path: string } {
  const cut = path.search(/[?#]/)
  const pathname = cut < 0 ? path : path.slice(0, cut)
  const query = cut < 0 ? '' : path.slice(cut)
  const clean = '/' + pathname.replace(/^\/+|\/+$/g, '')
  for (const locale of Object.keys(PATH_SEGMENTS) as Locale[]) {
    const prefix = prefixOf(locale)
    if (!prefix || (clean !== prefix && !clean.startsWith(`${prefix}/`))) continue
    const rest = clean.slice(prefix.length) || '/'
    const [, first = '', tail = ''] = rest.match(/^\/([^/]*)(.*)$/) ?? []
    const words = PATH_SEGMENTS[locale]
    const kind = (Object.keys(words) as DocKind[]).find((k) => words[k] === first)
    const word = kind ? PATH_SEGMENTS[DEFAULT_LOCALE][kind] : first
    return { locale, path: (word ? `/${word}${tail}` : '/') + query }
  }
  return { locale: DEFAULT_LOCALE, path: clean + query }
}

/**
 * The address bar path for a route path. On prerendered pages Next's usePathname()
 * can return the route the proxy rewrote to (/us/events/x, /ca/states/x) instead
 * of the public one (/events/x, /ca/provinces/x).
 */
export function publicPath(pathname: string): string {
  const internal = `/${DEFAULT_LOCALE}`
  if (pathname === internal || pathname.startsWith(`${internal}/`)) {
    return pathname.slice(internal.length) || '/'
  }
  const { locale, path } = splitSitePath(pathname)
  return localizePath(path, locale)
}
