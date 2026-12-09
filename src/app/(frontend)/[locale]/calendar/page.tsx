import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

import { Breadcrumbs } from '@/components/Breadcrumbs'
import { CalendarBar, CalendarTip } from '@/components/calendar/CalendarBar'
import { getBreadcrumbs } from '@/lib/breadcrumbs'
import { layoutRow } from '@/lib/calendar'
import { getCalendarEvents, getPageSeo } from '@/lib/data'
import { monthShort, shortRange } from '@/lib/dates'
import { isPartner } from '@/lib/format'
import { langOf } from '@/lib/locales'
import { routesFor } from '@/lib/routes'
import { cn } from '@/lib/utils'
import { resolveSeo } from '@/lib/seo'
import { pageKey } from '@/lib/indexable'
import { siteLocale } from '@/lib/site-locale'

// Phase 1: going state comes from localStorage in the browser, so the page is static.
export const revalidate = 3600

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/calendar'>): Promise<Metadata> {
  const locale = await siteLocale(params)
  const [page, t] = await Promise.all([
    getPageSeo(locale, '/calendar'),
    getTranslations({ locale, namespace: 'calendar' }),
  ])
  return resolveSeo(page?.seo, {
    locale,
    title: page?.title ?? t('metaTitle'),
    path: routesFor(locale).calendar(),
    key: pageKey.calendar,
  })
}

const MONTHS = Array.from({ length: 12 }, (_, i) => i)

/** Calendar (design `renderCalendar`): one row per segment, bars across the year. */
export default async function CalendarPage({ params }: PageProps<'/[locale]/calendar'>) {
  const locale = await siteLocale(params)
  const routes = routesFor(locale)
  const lang = langOf(locale)
  const [rows, t] = await Promise.all([
    getCalendarEvents(locale),
    getTranslations({ locale, namespace: 'calendar' }),
  ])
  return (
    <div className="wrap">
      <div className="page-h" style={{ paddingBottom: 0 }}>
        <Breadcrumbs crumbs={getBreadcrumbs('calendar', undefined, locale)} />
        <h1 className="display">{t('title')}</h1>
        <p>{t('intro')}</p>
      </div>
      <div className="cal">
        <div className="cal-in">
          <div className="cal-hd">
            <span />
            <div className="mths">
              {MONTHS.map((m) => (
                <span key={m}>{monthShort(m, lang)}</span>
              ))}
            </div>
          </div>
          {rows.map(({ segment, events }) => {
            const { bars, height } = layoutRow(events)
            return (
              <div key={segment.id} className="cal-row">
                <div className="lab">
                  <i style={{ background: segment.color }} />
                  {segment.label}
                </div>
                <div className="track" style={{ height }}>
                  {bars.map(({ event: e, leftPct, widthPct, top }) => (
                    <CalendarBar
                      key={e.id}
                      eventId={e.id}
                      href={routes.event(e.slug)}
                      className={cn('bar', !e.datesConfirmed && 'v', isPartner(e) && 'mp')}
                      style={{
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                        top,
                        background: segment.color,
                      }}
                      tip={`${e.name} · ${shortRange(e, lang)} · ${e.city?.name ?? e.region?.name ?? t('tipLocationTba')}${isPartner(e) ? ` · ${t('tipPartner')}` : ''}`}
                      label={`${e.name}, ${shortRange(e, lang)}`}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
        {/* Outside .cal-in, as in the design: wraps within the card on phones. */}
        <div className="cal-legend">
          <span>
            <i />
            {t('legend.confirmed')}
          </span>
          <span>
            <i
              style={{
                backgroundImage:
                  'repeating-linear-gradient(45deg,rgba(255,255,255,.6) 0 2px,transparent 2px 5px)',
              }}
            />
            {t('legend.toConfirm')}
          </span>
          <span>
            <i style={{ outline: '2px solid var(--brand)', outlineOffset: 1 }} />
            {t('legend.going')}
          </span>
          <span>
            <i style={{ boxShadow: '0 0 0 2px var(--bg),0 0 0 4px var(--brand)' }} />
            {t('legend.partner')}
          </span>
        </div>
      </div>
      <CalendarTip />
    </div>
  )
}
