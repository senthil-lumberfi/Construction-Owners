import type { Metadata } from 'next'
import { useTranslations } from 'next-intl'

import { Chip } from '@/components/Chip'
import { ListedElsewhere } from '@/components/ListedElsewhere'
import { DEFAULT_LOCALE } from '@/lib/locales'
import { messagesFor } from '@/lib/messages'
import { useRoutes } from '@/lib/use-routes'

/**
 * Static: a not-found page gets no params, and asking next-intl for the locale here
 * would read request headers and break the static pages that call notFound(). Both
 * sites use the same words ("Page not found").
 */
export const metadata: Metadata = {
  title: messagesFor(DEFAULT_LOCALE).notFound.metaTitle,
  robots: { index: false },
}

/**
 * 404 for the public site (unknown URLs, unpublished events, states and cities with
 * no events, items not listed on this country's site). The design has no 404, so
 * this uses its page header and chips. When the item is listed on the other site,
 * a link to it appears (looked up in the browser so pages stay static).
 */
export default function NotFound() {
  const t = useTranslations('notFound')
  const routes = useRoutes()
  return (
    <div className="wrap">
      <div className="page-h">
        <h1 className="display">{t('title')}</h1>
        <p>{t('lede')}</p>
        <ListedElsewhere />
      </div>
      <div className="ev-tags" style={{ marginTop: 8 }}>
        <Chip href={routes.home()}>{t('explore')}</Chip>
        <Chip href={routes.events()}>{t('allEvents')}</Chip>
        <Chip href={routes.calendar()}>{t('calendar')}</Chip>
        <Chip href={routes.guide('must-attend-2027')}>{t('top10')}</Chip>
      </div>
    </div>
  )
}
