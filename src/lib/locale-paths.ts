/**
 * Public address of a document in each locale, e.g. /events/x (US) and
 * /ca/events/x (Canada). Client-safe.
 *
 * The Canadian path words are provisional until the Phase 2 routing is agreed
 * (regions use "provinces" there).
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
