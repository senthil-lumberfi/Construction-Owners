/**
 * Country sites and content locales. Client-safe, no imports.
 *
 * A locale is a language version of one country site. Today each country has one
 * English locale (us, ca). A French Canadian site later only needs another entry
 * here (e.g. `{ code: 'fr-ca', country: 'ca', … }`) plus its translations.
 *
 * "Available in" and "Show on" store countries, not locales, so adding a language
 * doesn't touch content that is already set up.
 */

export const COUNTRIES = [
  { code: 'us', label: 'United States', short: 'US' },
  { code: 'ca', label: 'Canada', short: 'Canada' },
] as const
export type Country = (typeof COUNTRIES)[number]['code']
export const COUNTRY_CODES = COUNTRIES.map((c) => c.code) as Country[]

export const LOCALES = [
  { code: 'us', label: 'United States', country: 'us', lang: 'en-US', prefix: '' },
  { code: 'ca', label: 'Canada', country: 'ca', lang: 'en-CA', prefix: '/ca' },
] as const
export type Locale = (typeof LOCALES)[number]['code']
export const LOCALE_CODES = LOCALES.map((l) => l.code) as Locale[]
export const DEFAULT_LOCALE: Locale = 'us'

export const isLocale = (v: unknown): v is Locale => LOCALE_CODES.includes(v as Locale)

/** The country a locale belongs to. */
export const countryOf = (locale: string | null | undefined): Country =>
  LOCALES.find((l) => l.code === locale)?.country ?? 'us'

/** Path prefix of a locale's site ('' for the US, '/ca' for Canada). */
export const prefixOf = (locale: Locale): string =>
  LOCALES.find((l) => l.code === locale)?.prefix ?? ''
