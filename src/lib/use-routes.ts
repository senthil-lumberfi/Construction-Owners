/** Route builders for the current locale, in client (and non-async server) components. */
import { useLocale } from 'next-intl'
import { useMemo } from 'react'

import { DEFAULT_LOCALE, isLocale, langOf, type Locale } from './locales'
import { routesFor } from './routes'

export function useCurrentLocale(): Locale {
  const locale = useLocale()
  return isLocale(locale) ? locale : DEFAULT_LOCALE
}

export function useRoutes() {
  const locale = useCurrentLocale()
  return useMemo(() => routesFor(locale), [locale])
}

/** BCP 47 language of the current site ('en-US' / 'en-CA'), for dates and numbers. */
export function useLang(): string {
  return langOf(useCurrentLocale())
}
