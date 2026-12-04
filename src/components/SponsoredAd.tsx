/**
 * Sponsored placement (design `adHTML`): full-width banner, or `side` in the event
 * sidebar. Links open in a new tab with rel="noopener sponsored" (spec §5).
 */
import type { Sponsor } from '@/lib/types'
import { cn } from '@/lib/utils'
import { hasContent } from '@/lib/hasContent'

export function SponsoredAd({
  sponsor,
  side = false,
}: {
  sponsor: Sponsor | null
  side?: boolean
}) {
  if (!sponsor || !hasContent(sponsor.url) || !hasContent(sponsor.headline)) return null
  return (
    <aside className={cn('ad', side && 'side')} aria-label="Sponsored">
      <span className="spon">Sponsored</span>
      {hasContent(sponsor.wordmark) ? <span className="lw">{sponsor.wordmark}</span> : null}
      <div>
        <b>{sponsor.headline}</b>
        {hasContent(sponsor.body) ? <p>{sponsor.body}</p> : null}
      </div>
      <a className="btn" href={sponsor.url} target="_blank" rel="noopener sponsored">
        {sponsor.ctaLabel || 'Learn more'}
      </a>
    </aside>
  )
}
