/**
 * Sponsored placement (reference `adHTML`): banner (home, listings) or sidebar
 * (event page). Links open in a new tab with rel="noopener sponsored" (spec §5).
 */
import type { Sponsor } from '@/lib/types'
import { cn } from '@/lib/utils'

export function SponsoredAd({
  sponsor,
  variant = 'banner',
}: {
  sponsor: Sponsor | null
  variant?: 'banner' | 'sidebar'
}) {
  if (!sponsor) return null
  return (
    <aside className={cn('ad', variant === 'sidebar' && 'side')} aria-label="Sponsored">
      <span className="spon">Sponsored</span>
      <span className="lw">{sponsor.wordmark}</span>
      <div>
        <b>{sponsor.headline}</b>
        <p>{sponsor.body}</p>
      </div>
      <a className="btn" href={sponsor.url} target="_blank" rel="noopener sponsored">
        {sponsor.ctaLabel}
      </a>
    </aside>
  )
}
