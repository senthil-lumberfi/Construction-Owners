/**
 * Sponsored placement (live site `adHTML`): full-width banner, or `stack` in the
 * event sidebar. Links open in a new tab with rel="noopener sponsored" (spec §5).
 */
import type { Sponsor } from '@/lib/types'
import { cn } from '@/lib/utils'

export function SponsoredAd({
  sponsor,
  stack = false,
}: {
  sponsor: Sponsor | null
  stack?: boolean
}) {
  if (!sponsor) return null
  return (
    <aside className={cn('ad', stack && 'stack')} aria-label="Sponsored">
      <span className="lbl">Sponsored</span>
      <div className="mark" aria-hidden="true">
        {sponsor.wordmark}
      </div>
      <p>
        <b>{sponsor.headline}</b>
        {sponsor.body}
      </p>
      <a className="adcta" href={sponsor.url} target="_blank" rel="noopener sponsored">
        {sponsor.ctaLabel}
      </a>
    </aside>
  )
}
