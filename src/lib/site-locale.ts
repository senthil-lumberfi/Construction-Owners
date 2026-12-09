import 'server-only'

import { notFound } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'

import { isLocale, type Locale } from './locales'

/**
 * The site's locale from a page's or layout's [locale] param; any other value is a
 * 404. Also tells next-intl the locale so the page can render statically.
 */
export async function siteLocale(params: Promise<{ locale: string }>): Promise<Locale> {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  setRequestLocale(locale)
  return locale
}
