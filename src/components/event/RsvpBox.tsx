'use client'

/**
 * "Planning to attend?" box (design `.plan`): going toggle, the event guide when the
 * event has one (profile-gated, opens in a new tab), the organizer's site and our
 * coverage when there are links.
 */
import { useTranslations } from 'next-intl'

import { GoingButton } from '@/components/GoingButton'
import { useGuideOpen } from '@/components/event/useDownloads'
import type { Event } from '@/lib/types'

export function RsvpBox({ event }: { event: Event }) {
  const t = useTranslations('rsvpBox')
  const openGuide = useGuideOpen()
  const site =
    event.websiteUrl && !/constructionowners\.com/i.test(event.websiteUrl) ? event.websiteUrl : null

  return (
    <div className="plan">
      <div className="ph">{t('title')}</div>
      <div className="pb">
        <p>{event.guide ? t('body') : t('bodyNoGuide')}</p>
        <div className="btns">
          <GoingButton eventId={event.id} eventName={event.name} small={false} />
          {event.guide ? (
            <button type="button" className="btn sec" onClick={() => openGuide(event)}>
              {event.guide.label}
            </button>
          ) : null}
          {site ? (
            <a className="btn sec" href={site} target="_blank" rel="noopener">
              {t('officialSite')}
            </a>
          ) : null}
          {event.coverageUrl ? (
            <a className="btn sec" href={event.coverageUrl} target="_blank" rel="noopener">
              {t('coverage')}
            </a>
          ) : null}
        </div>
      </div>
    </div>
  )
}
