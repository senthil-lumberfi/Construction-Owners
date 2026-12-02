/** The four transactional emails (spec §7d). */
import { Heading, Text } from '@react-email/components'

import {
  EmailLayout,
  EventActions,
  EventCard,
  styles as s,
  type EmailEvent,
  type EmailLinks,
} from './Layout'

const ATTENDEE_REASON = 'You get this email because you said you’re going to this event.'
const SUBSCRIBER_REASON = 'You get this email because you asked for updates about this event.'

type Audience = 'attendee' | 'subscriber'
const reasonFor = (a: Audience) => (a === 'attendee' ? ATTENDEE_REASON : SUBSCRIBER_REASON)

export function Confirmation({
  event,
  links,
  name,
}: {
  event: EmailEvent
  links: EmailLinks
  name: string
}) {
  return (
    <EmailLayout preview={`You’re going to ${event.name}`} links={links} reason={ATTENDEE_REASON}>
      <Heading as="h1" style={s.h1}>
        You’re going to {event.name}
      </Heading>
      <Text style={s.p}>
        Thanks{name ? `, ${name.split(' ')[0]}` : ''}. It’s on your list in My events. We’ll email
        you if the dates, venue or status change, and remind you two weeks and two days before it
        starts.
      </Text>
      <EventCard event={event} />
      <Text style={s.p}>
        Download the free planning guide from the event page before you book travel.
      </Text>
      <EventActions event={event} links={links} />
    </EmailLayout>
  )
}

export function SubscribeConfirmation({ event, links }: { event: EmailEvent; links: EmailLinks }) {
  return (
    <EmailLayout
      preview={`Alerts are on for ${event.name}`}
      links={links}
      reason={SUBSCRIBER_REASON}
    >
      <Heading as="h1" style={s.h1}>
        Alerts are on for {event.name}
      </Heading>
      <Text style={s.p}>
        We’ll email you if the dates, venue or registration details change, and remind you before it
        starts. You can turn alerts off anytime.
      </Text>
      <EventCard event={event} />
      <EventActions event={event} links={links} />
    </EmailLayout>
  )
}

export function Reminder({
  event,
  links,
  days,
  audience,
}: {
  event: EmailEvent
  links: EmailLinks
  days: 14 | 2
  audience: Audience
}) {
  const when = days === 14 ? 'in two weeks' : 'in two days'
  return (
    <EmailLayout
      preview={`${event.name} starts ${when}`}
      links={links}
      reason={reasonFor(audience)}
    >
      <Heading as="h1" style={s.h1}>
        {event.name} starts {when}
      </Heading>
      <Text style={s.p}>
        {days === 14
          ? 'Now is a good time to lock in your hotel, pick your sessions and set meetings with the people you want to see.'
          : 'Last check before you travel: confirm your registration, your hotel and the meetings on your list.'}
      </Text>
      <EventCard event={event} />
      <EventActions event={event} links={links} />
    </EmailLayout>
  )
}

export interface EventChange {
  label: string
  from: string
  to: string
}

export function EventUpdate({
  event,
  links,
  title,
  changes,
  audience,
}: {
  event: EmailEvent
  links: EmailLinks
  /** "Dates confirmed", "Date change", "Location update", "Cancelled" */
  title: string
  changes: EventChange[]
  audience: Audience
}) {
  return (
    <EmailLayout preview={`${title}: ${event.name}`} links={links} reason={reasonFor(audience)}>
      <Heading as="h1" style={s.h1}>
        {title}: {event.name}
      </Heading>
      <Text style={s.p}>
        {event.cancelled
          ? 'The organizer has cancelled this event. If you booked travel, check the organizer’s site for refund details.'
          : 'The organizer has updated this event. Here’s what changed:'}
      </Text>
      {changes.map((c) => (
        <Text key={c.label} style={{ ...s.p, margin: '0 0 8px' }}>
          <strong>{c.label}:</strong>{' '}
          {c.from ? <span style={{ textDecoration: 'line-through' }}>{c.from}</span> : null}
          {c.from ? ' → ' : ''}
          {c.to}
        </Text>
      ))}
      <EventCard event={event} />
      <EventActions event={event} links={links} />
    </EmailLayout>
  )
}
