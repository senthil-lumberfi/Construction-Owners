'use client'

import { useTranslations } from 'next-intl'

import { LOCALE_CODES, LOCALES, type Country, type Locale } from '@/lib/locales'
import { usePublicPathname } from '@/lib/use-public-pathname'
import { useCurrentLocale } from '@/lib/use-routes'

/** Link that moves to `to`'s site, on the same page when it exists there. */
export const switchHref = (to: Locale, from: string) =>
  `/api/switch-site?to=${to}&from=${encodeURIComponent(from)}`

const countryOf = (l: Locale): Country => LOCALES.find((x) => x.code === l)?.country ?? 'us'

/** 13 stripes, alternating red and white, top and bottom red. */
const US_STRIPES = Array.from({ length: 7 }, (_, i) => i * 2)

/**
 * Small decorative flag before "US" / "CA" (inline SVG: emoji flags show as letters on
 * Windows). Simplified for 16×12: the US canton has no stars.
 */
function Flag({ country }: { country: Country }) {
  return (
    <svg
      className="flag"
      viewBox="0 0 16 12"
      width="16"
      height="12"
      aria-hidden="true"
      focusable="false"
    >
      {country === 'ca' ? (
        <>
          <rect width="16" height="12" fill="#fff" />
          <rect width="4" height="12" fill="#D52B1E" />
          <rect x="12" width="4" height="12" fill="#D52B1E" />
          <path
            fill="#D52B1E"
            d="M8 2.2l.7 1.3.9-.4-.3 1.9 1.3-1 .3.8 1-.2-.5 1.5.5.3-2 1.6.2.7-1.85-.3v1.4h-.5V8.4L5.9 8.7l.2-.7-2-1.6.5-.3-.5-1.5 1 .2.3-.8 1.3 1-.3-1.9.9.4z"
          />
        </>
      ) : (
        <>
          <rect width="16" height="12" fill="#fff" />
          {US_STRIPES.map((i) => (
            <rect key={i} y={(i * 12) / 13} width="16" height={12 / 13} fill="#B22234" />
          ))}
          <rect width="7.2" height={(7 * 12) / 13} fill="#3C3B6E" />
        </>
      )}
    </svg>
  )
}

/**
 * Header "US | CA": the current site is marked, the other links across. The header
 * shows it beside the nav on wide screens and inside the menu on phones (`inMenu`).
 */
export function SiteSwitcher({ inMenu = false }: { inMenu?: boolean }) {
  const t = useTranslations('switcher')
  const locale = useCurrentLocale()
  const pathname = usePublicPathname()
  return (
    <nav className={inMenu ? 'site-switch in-menu' : 'site-switch'} aria-label={t('label')}>
      {LOCALE_CODES.map((l) =>
        l === locale ? (
          <span key={l} className="on" aria-current="true" title={t(`${l}.title`)}>
            <Flag country={countryOf(l)} />
            {t(`${l}.short`)}
          </span>
        ) : (
          <a
            key={l}
            href={switchHref(l, pathname)}
            rel="nofollow"
            hrefLang={t(`${l}.lang`)}
            title={t(`${l}.title`)}
          >
            <Flag country={countryOf(l)} />
            {t(`${l}.short`)}
          </a>
        ),
      )}
    </nav>
  )
}
