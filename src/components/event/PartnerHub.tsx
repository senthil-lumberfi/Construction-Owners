/**
 * Media partner hub pieces (spec §4a, design `hubHTML`): banner and the News
 * feed section. Rendered only when the event's partnerType is "partner".
 */
import Image from 'next/image'
import { useTranslations } from 'next-intl'

import { UiIcon } from '@/components/icons'
import { fmtDate } from '@/lib/dates'
import { joinParts } from '@/lib/hasContent'
import type { NewsItem } from '@/lib/types'
import { useLang } from '@/lib/use-routes'

export function PartnerBanner({ shortName }: { shortName: string }) {
  const t = useTranslations('hub')
  return (
    <div className="mp-banner">
      <Image className="co" src="/brand/logo-icon.png" alt="" width={44} height={44} unoptimized />
      <div>
        <b>{t('bannerTitle', { name: shortName })}</b>
        <span>{t('bannerBody')}</span>
      </div>
    </div>
  )
}

/** Hidden when there are no stories (the hub nav drops its link too). */
export function NewsFeed({ news, live }: { news: NewsItem[]; live: boolean }) {
  const t = useTranslations('hub')
  const lang = useLang()
  const items = [...news].sort((a, b) => b.date.localeCompare(a.date))
  if (!items.length) return null
  return (
    <div className="ev-sec" id="hub-news">
      <div className="sec-head">
        <h2>
          <span className="ic">
            <UiIcon name="news" />
          </span>
          {t('news')}
        </h2>
        {live ? (
          <span className="live">
            <i />
            {t('live')}
          </span>
        ) : (
          <small>{t('stories', { count: items.length })}</small>
        )}
      </div>
      <div className="news">
        {items.map((n, i) => {
          const lead = i === 0
          const body = (
            <>
              {lead ? null : (
                <div className="nd">
                  <b>{fmtDate(n.date, { month: 'short', day: 'numeric' }, lang)}</b>
                  {n.date.slice(0, 4)}
                </div>
              )}
              <div>
                <span className="tag">
                  {lead ? joinParts([n.tag, fmtDate(n.date, undefined, lang)], ' · ') : n.tag}
                </span>
                <h3>{n.title}</h3>
                {n.excerpt ? <p>{n.excerpt}</p> : null}
              </div>
            </>
          )
          const cls = lead ? 'news-item lead-story' : 'news-item'
          return n.url ? (
            <a key={n.id} className={cls} href={n.url} target="_blank" rel="noopener">
              {body}
            </a>
          ) : (
            <div key={n.id} className={cls}>
              {body}
            </div>
          )
        })}
      </div>
      <div className="news-more">
        <a
          className="link"
          href="https://www.constructionowners.com/news"
          target="_blank"
          rel="noopener"
        >
          {t('moreNews')}
        </a>
      </div>
    </div>
  )
}
