'use client'

import { useTranslations } from 'next-intl'
import { useState, useSyncExternalStore } from 'react'

import { COUNTRY_CODES, LOCALES, type Locale } from '@/lib/locales'
import {
  GEO_COOKIE,
  GEO_DISMISSED_COOKIE,
  SITE_COOKIE,
  YEAR_SECONDS,
  readCookie,
} from '@/lib/site-cookies'
import { usePublicPathname } from '@/lib/use-public-pathname'
import { useCurrentLocale } from '@/lib/use-routes'

import { switchHref } from './SiteSwitcher'

const noopSubscribe = () => () => {}

/**
 * The site for the visitor's country when it isn't this one, from the cookie the
 * proxy sets; null once they've closed the bar or picked a site with the switcher.
 */
function suggestedSite(current: Locale): Locale | null {
  if (readCookie(GEO_DISMISSED_COOKIE) || readCookie(SITE_COOKIE)) return null
  const country = readCookie(GEO_COOKIE)?.toLowerCase()
  if (!country || !(COUNTRY_CODES as string[]).includes(country)) return null
  const site = LOCALES.find((l) => l.country === country)?.code ?? null
  return site && site !== current ? site : null
}

/**
 * "Visiting from Canada? View the Canada site" above the header. Never redirects;
 * closing it is remembered for a year. Shown after hydration only (pages are static).
 */
export function GeoBar() {
  const t = useTranslations('geo')
  const locale = useCurrentLocale()
  const pathname = usePublicPathname()
  const [closed, setClosed] = useState(false)
  const site = useSyncExternalStore(
    noopSubscribe,
    () => suggestedSite(locale),
    () => null,
  )
  if (!site || closed) return null

  const close = () => {
    document.cookie = `${GEO_DISMISSED_COOKIE}=1; path=/; max-age=${YEAR_SECONDS}; samesite=lax`
    setClosed(true)
  }

  return (
    <div className="geo-bar" role="region" aria-label={t('label')}>
      <div className="wrap">
        <p>
          {t(`${site}.question`)}{' '}
          <a href={switchHref(site, pathname)} rel="nofollow">
            {t(`${site}.link`)}
          </a>
        </p>
        <button type="button" className="geo-close" onClick={close} aria-label={t('close')}>
          ×
        </button>
      </div>
    </div>
  )
}
