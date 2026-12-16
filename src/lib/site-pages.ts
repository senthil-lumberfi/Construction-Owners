/**
 * Content pages (Content → Pages): rich-text pages at /<slug> and /ca/<slug>, such as
 * the privacy policy. Pure and client-safe.
 */
import { PATH_SEGMENTS } from './locale-paths.ts'
import { LOCALE_CODES } from './locales.ts'

/** The privacy policy page: the footer, the forms and the emails link to it once it's published. */
export const PRIVACY_SLUG = 'privacy-policy'

/**
 * First path parts the site already uses: a page with one of these slugs would never
 * show (the other route wins), so the admin refuses them.
 */
export const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  ...LOCALE_CODES,
  ...LOCALE_CODES.flatMap((l) => Object.values(PATH_SEGMENTS[l])),
  'events',
  'calendar',
  'months',
  'my-events',
  'unsubscribe',
  'admin',
  'api',
  'next',
  'sitemap',
  'robots',
  'brand',
])

export function validatePageSlug(value: unknown): true | string {
  const slug = typeof value === 'string' ? value.trim() : ''
  return slug && RESERVED_SLUGS.has(slug)
    ? `“${slug}” is already used by another part of the site. Choose a different slug.`
    : true
}

/** The form note "… See our [Privacy policy]." split around the words in square brackets. */
export interface NoteParts {
  before: string
  /** The words in [square brackets]; empty when there are none. */
  link: string
  after: string
}

export function noteParts(text: string | null | undefined): NoteParts {
  const value = (text ?? '').trim()
  const m = /^([\s\S]*?)\[([^\]]+)\]([\s\S]*)$/.exec(value)
  if (!m || !m[2].trim()) return { before: value.replace(/[[\]]/g, ''), link: '', after: '' }
  return { before: m[1], link: m[2].trim(), after: m[3].replace(/[[\]]/g, '') }
}

/** Default form note (Navigation & footer → Privacy). */
export const FORM_PRIVACY_NOTE =
  'We use your details to send event updates. See our [Privacy policy].'
