'use client'

/**
 * "Planning to attend?" box (design `.plan`): going toggle, planning guide download
 * (profile-gated), the organizer's site and our coverage when there are links.
 */
import { useTranslations } from 'next-intl'

import { GoingButton } from '@/components/GoingButton'
import { useGuideDownload } from '@/components/event/useDownloads'
import type { Event } from '@/lib/types'

export function RsvpBox({ event }: { event: Event }) {
  const t = useTranslations('rsvpBox')
  const downloadGuide = useGuideDownload()
  const site =
    event.websiteUrl && !/constructionowners\.com/i.test(event.websiteUrl) ? event.websiteUrl : null

  return (
    <div className="plan">
      <div className="ph">{t('title')}</div>
      <div className="pb">
        <p>{t('body')}</p>
        <div className="btns">
          <GoingButton eventId={event.id} eventName={event.name} small={false} />
          <button type="button" className="btn sec" onClick={() => downloadGuide(event)}>
            {t('download')}
          </button>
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
