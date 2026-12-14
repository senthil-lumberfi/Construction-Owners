'use client'

/**
 * The event page's guide button (spec §7b): profile-gated (name, company and role
 * first), then the event's guide (Events → Event guide) opens in a new tab.
 *
 * The tab opens straight away with the address the page already has: browsers only
 * allow a new tab shortly after the click (or the form's submit), and waiting for the
 * server first could miss that window on a slow response. The download is recorded
 * for Insights in the background.
 */
import { useVisitor } from '@/components/VisitorProvider'
import { visitorStore } from '@/lib/local-store'
import type { Locale } from '@/lib/locales'
import type { Event } from '@/lib/types'
import { useCurrentLocale } from '@/lib/use-routes'

/** Records the download (guide-downloads); `keepalive` lets it finish if the page goes. */
const recordGuide = (slug: string, locale: Locale) =>
  fetch(`/api/events/${encodeURIComponent(slug)}/guide?locale=${locale}`, {
    method: 'POST',
    credentials: 'same-origin',
    keepalive: true,
  })

/** Opens `url` in a new tab; the same tab when the browser blocks the new one. */
function openInNewTab(url: string) {
  const tab = window.open(url, '_blank')
  if (tab) tab.opener = null
  else window.location.assign(url)
}

export function useGuideOpen() {
  const locale = useCurrentLocale()
  const { requireProfile, markGuideDownloaded } = useVisitor()

  return async function openGuide(event: Event) {
    if (!event.guide) return
    if (!(await requireProfile('guide'))) return
    markGuideDownloaded(event.id)
    const recorded = recordGuide(event.slug, locale).catch(() => null)
    openInNewTab(event.guide.url)
    // The visitor cookie was gone: the next guide or RSVP asks for the profile again.
    if ((await recorded)?.status === 401) visitorStore.forgetVisitor()
  }
}
