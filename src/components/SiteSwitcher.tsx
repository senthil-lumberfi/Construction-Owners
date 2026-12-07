'use client'

import { useTranslations } from 'next-intl'

import { LOCALE_CODES, type Locale } from '@/lib/locales'
import { usePublicPathname } from '@/lib/use-public-pathname'
import { useCurrentLocale } from '@/lib/use-routes'

/** Link that moves to `to`'s site, on the same page when it exists there. */
export const switchHref = (to: Locale, from: string) =>
  `/api/switch-site?to=${to}&from=${encodeURIComponent(from)}`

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
            {t(`${l}.short`)}
          </a>
        ),
      )}
    </nav>
  )
}
