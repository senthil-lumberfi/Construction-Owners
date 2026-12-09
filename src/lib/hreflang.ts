/**
 * hreflang links (spec Phase 4): the same page on each site, by language tag.
 * Both sites → en-US, en-CA and x-default (the US page). One site only → just its
 * own tag. Used by page metadata and the sitemap, so they always agree. Pure.
 */
import { DEFAULT_LOCALE, LOCALES, type Locale } from './locales.ts'

/** A page's path on each site that has it (indexable versions only). */
export type LocalePaths = Partial<Record<Locale, string>>

/** Absolute URL of a site path ('/' → 'https://site/'); absolute URLs pass through. */
export const absUrl = (base: string, path: string) =>
  /^https?:\/\//.test(path)
    ? path
    : `${base.replace(/\/+$/, '')}${path.startsWith('/') ? '' : '/'}${path}`

export function hreflangLinks(paths: LocalePaths, base: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const l of LOCALES) {
    const path = paths[l.code]
    if (path) out[l.lang] = absUrl(base, path)
  }
  const fallback = paths[DEFAULT_LOCALE]
  if (fallback && Object.keys(out).length > 1) out['x-default'] = absUrl(base, fallback)
  return out
}
