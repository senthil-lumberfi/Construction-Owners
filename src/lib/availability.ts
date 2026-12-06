/**
 * "Available in" (which country sites show an item) and per-locale required fields.
 * Pure, so it can be unit-tested.
 */
import { COUNTRY_CODES, DEFAULT_LOCALE, countryOf, isLocale, type Country } from './locales.ts'

/** Countries an item is available in; anything missing or invalid counts as US only (the migration default). */
export function availableCountries(value: unknown): Country[] {
  const list = Array.isArray(value)
    ? value.filter((v): v is Country => COUNTRY_CODES.includes(v))
    : []
  return list.length ? list : ['us']
}

export const isAvailableIn = (value: unknown, country: Country): boolean =>
  availableCountries(value).includes(country)

/**
 * Must a required, localized field have a value in `locale`?
 *
 * Empty fields in other locales fall back to the default (US) locale, so:
 * - Items without "Available in" (globals, media): only the default locale must be filled.
 * - The default locale must be filled when the item is available there.
 * - Another locale must be filled only when the item isn't available in the default
 *   locale's country (Canada-only), because then there's nothing to fall back to.
 * - Never in a locale whose country doesn't show the item.
 */
export function mustFill(locale: string | null | undefined, availableIn?: unknown): boolean {
  const loc = isLocale(locale) ? locale : DEFAULT_LOCALE
  if (availableIn === undefined) return loc === DEFAULT_LOCALE
  const countries = availableCountries(availableIn)
  if (!countries.includes(countryOf(loc))) return false
  if (loc === DEFAULT_LOCALE) return true
  return !countries.includes(countryOf(DEFAULT_LOCALE))
}

/** The locale the editor should open an item in: its own site's locale when it's in one country only. */
export function editorLocaleFor(availableIn: unknown, current: string): string | null {
  const countries = availableCountries(availableIn)
  if (countries.length !== 1) return null
  if (countryOf(current) === countries[0]) return null
  return countries[0] === 'us' ? DEFAULT_LOCALE : countries[0]
}

/** "Shown on" check for a section: { us: true, ca: false } → visible on the US site only. */
export function showsOn(showOn: unknown, country: Country): boolean {
  if (!showOn || typeof showOn !== 'object') return true
  const v = (showOn as Record<string, unknown>)[country]
  return v !== false
}
