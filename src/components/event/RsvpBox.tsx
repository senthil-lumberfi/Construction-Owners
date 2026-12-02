'use client'

/**
 * "Planning to attend?" box (live site `.rsvp`): going toggle, planning guide
 * download (profile-gated) and one official-site or coverage link.
 */
import { GoingButton } from '@/components/GoingButton'
import { useGuideDownload } from '@/components/event/useDownloads'
import { useVisitor } from '@/components/VisitorProvider'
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
  const { isGoing, guides } = useVisitor()
  const going = isGoing(event.id)
  const downloaded = guides.includes(event.id)

  // Live site: one button. Coverage events link to our coverage, others to the organizer.
  const coverage = event.partnerType === 'coverage' && event.coverageUrl
  const siteUrl = coverage ? event.coverageUrl : event.websiteUrl

  const downloadGuide = useGuideDownload(sponsor)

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
        <button type="button" className="btn ghost" onClick={() => downloadGuide(event, related)}>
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
