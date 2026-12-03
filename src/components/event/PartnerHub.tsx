/**
 * Media partner hub pieces (spec §4a, design `hubHTML`): banner and the News
 * feed section. Rendered only when the event's partnerType is "partner".
 */
import Image from 'next/image'

import { UiIcon } from '@/components/icons'
import { fmtDate } from '@/lib/dates'
import type { NewsItem } from '@/lib/types'

export function PartnerBanner({ shortName }: { shortName: string }) {
  return (
    <div className="mp-banner">
      <Image className="co" src="/brand/logo-icon.png" alt="" width={44} height={44} unoptimized />
      <div>
        <b>Construction Owners is the official media partner of {shortName} 2027</b>
        <span>News, on-site interviews and photos from the floor, all in one place.</span>
      </div>
    </div>
  )
}

export function NewsFeed({ news, live }: { news: NewsItem[]; live: boolean }) {
  const items = [...news].sort((a, b) => b.date.localeCompare(a.date))
  return (
    <div className="ev-sec" id="hub-news">
      <div className="sec-head">
        <h2>
          <span className="ic">
            <UiIcon name="news" />
          </span>
          News feed
        </h2>
        {live ? (
          <span className="live">
            <i />
            Live
          </span>
        ) : (
          <small>
            {items.length} {items.length === 1 ? 'story' : 'stories'}
          </small>
        )}
      </div>
      {items.length ? (
        <>
          <div className="news">
            {items.map((n, i) => {
              const lead = i === 0
              const body = (
                <>
                  {lead ? null : (
                    <div className="nd">
                      <b>{fmtDate(n.date, { month: 'short', day: 'numeric' })}</b>
                      {n.date.slice(0, 4)}
                    </div>
                  )}
                  <div>
                    <span className="tag">{lead ? `${n.tag} · ${fmtDate(n.date)}` : n.tag}</span>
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
              More news on ConstructionOwners.com →
            </a>
          </div>
        </>
      ) : (
        <div className="empty">
          Coverage starts closer to the event. Subscribe above to get stories as they publish.
        </div>
      )}
    </div>
  )
}
