'use client'

/**
 * "Planning to attend?" box (live site `.rsvp`): going toggle, planning guide
 * download (profile-gated) and one official-site or coverage link.
 */
import { GoingButton } from '@/components/GoingButton'
import { useToast, useVisitor } from '@/components/VisitorProvider'
import { guideFilename, guideHTML } from '@/lib/guide-file'
import { visitorStore } from '@/lib/local-store'
import type { Event, Sponsor } from '@/lib/types'

export function RsvpBox({
  event,
  related,
  sponsor,
}: {
  event: Event
  related: Event[]
  sponsor: Sponsor | null
}) {
  const { isGoing, guides, requireProfile, markGuideDownloaded } = useVisitor()
  const toast = useToast()
  const going = isGoing(event.id)
  const downloaded = guides.includes(event.id)

  // Live site: one button. Coverage events link to our coverage, others to the organizer.
  const coverage = event.partnerType === 'coverage' && event.coverageUrl
  const siteUrl = coverage ? event.coverageUrl : event.websiteUrl

  async function download() {
    if (!(await requireProfile('guide'))) return
    markGuideDownloaded(event.id)
    try {
      // Read the store directly: the profile may have been saved a moment ago.
      const html = guideHTML({
        event,
        related,
        sponsor,
        preparedFor: visitorStore.getSnapshot().me?.fullName ?? null,
      })
      const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
      const a = document.createElement('a')
      a.href = url
      a.download = guideFilename(event)
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 2000)
      toast('Guide downloaded.')
    } catch {
      toast('Downloads aren’t available here. Open this page in a browser to save the guide.')
    }
  }

  return (
    <div className="rsvp">
      <div className="rh">Planning to attend?</div>
      <div className="rb">
        <p>
          {going
            ? 'You’re on the list. Grab the planning guide before you book travel.'
            : 'Let us know you’re going and get a free planning guide for this event.'}
        </p>
        <GoingButton eventId={event.id} eventName={event.name} small={false} />
        <button type="button" className="btn ghost" onClick={download}>
          {downloaded ? 'Download the guide again' : 'Download event guide'}
        </button>
        {siteUrl ? (
          <a className="btn ghost" href={siteUrl} target="_blank" rel="noopener">
            {coverage ? 'Read our coverage' : 'Official site'}
          </a>
        ) : null}
      </div>
    </div>
  )
}
