/**
 * Per-request next-intl config: the locale comes from the URL (see ./routing) and
 * the fixed UI text from messages/<locale>.json.
 */
import { hasLocale } from 'next-intl'
import { getRequestConfig } from 'next-intl/server'

import { routing } from './routing'

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
    // Dates are formatted by src/lib/dates (each event keeps its own day); this only
    // keeps next-intl from guessing a time zone.
    timeZone: 'UTC',
  }
})
