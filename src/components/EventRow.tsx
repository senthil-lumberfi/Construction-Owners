/**
 * List row (design `rowHTML`): mini poster, name, dates + place, chips, going count
 * and button. Ranked guides add the rank number and the "why" line (or the audience).
 * Shared component: server-rendered on listing pages, rendered in the browser on
 * All events and My events.
 */
import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { EventChips } from '@/components/Chip'
import { GoingButton, GoingLabel } from '@/components/GoingButton'
import { Poster } from '@/components/Poster'
import { shortRange, whenText } from '@/lib/dates'
import { fullPlace } from '@/lib/format'
import type { Locale } from '@/lib/locales'
import { routesFor } from '@/lib/routes'
import { useLang, useRoutes } from '@/lib/use-routes'
import type { Event } from '@/lib/types'
import { joinParts, text } from '@/lib/hasContent'

export function EventRow({
  event,
  rank,
  why,
  visitorId,
  emailTag,
  locale,
  siteTag,
}: {
  event: Event
  rank?: number
  /** Ranked guides: "why it made the list"; falls back to the audience. */
  why?: string | null
  /** My events: the row is one email's RSVP (its button removes only that one). */
  visitorId?: string
  /** My events with several emails: the masked email (n***@gmail.com). */
  emailTag?: string | null
  /** My events: link to the event on this site (the one its RSVP was made on). */
  locale?: Locale
  /** My events with RSVPs from both sites: "US" or "Canada". */
  siteTag?: string | null
}) {
  const t = useTranslations('list')
  const here = useRoutes()
  const routes = locale ? routesFor(locale) : here
  const lang = useLang()
  const href = routes.event(event.slug)
  // Ranked guides: the "why" line, else the audience (agreed fallback); nothing when both are empty.
  const blurb = text(why) ?? (text(event.audience)?.replace(/\.?$/, '.') || null)
  return (
    <div className="row">
      {rank ? <span className="rk">{rank}</span> : null}
      <Link href={href} tabIndex={-1} aria-hidden="true">
        <Poster event={event} variant="mini" />
      </Link>
      <div className="info">
        <h3>
          <Link href={href}>{event.name}</Link>
        </h3>
        <p>
          {joinParts([whenText(event, (d) => shortRange(d, lang)), fullPlace(event)])}
          {rank && blurb ? `. ${blurb}` : ''}
        </p>
        <div className="tags">
          <EventChips event={event} />
          {emailTag ? (
            <span className="etag">
              <span className="sr">{t('rsvpEmail')} </span>
              {emailTag}
            </span>
          ) : null}
          {siteTag ? (
            <span className="etag">
              <span className="sr">{t('siteLabel')} </span>
              {siteTag}
            </span>
          ) : null}
        </div>
      </div>
      <div className="act">
        <GoingLabel eventId={event.id} />
        <GoingButton eventId={event.id} eventName={event.name} visitorId={visitorId} />
      </div>
    </div>
  )
}
