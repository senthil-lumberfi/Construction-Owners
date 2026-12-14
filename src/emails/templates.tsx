/**
 * The four transactional emails (spec §7d). Text comes from messages/<locale>.json
 * `emails`, in the recipient's site locale (`links.t`).
 */
import { Heading, Text } from '@react-email/components'

import {
  EmailLayout,
  EventActions,
  EventCard,
  styles as s,
  type EmailEvent,
  type EmailLinks,
} from './Layout'
import type { EmailText } from './text'

type Audience = 'attendee' | 'subscriber'
const reasonFor = (t: EmailText, a: Audience) =>
  a === 'attendee' ? t('reasonAttendee') : t('reasonSubscriber')

export function Confirmation({
  event,
  links,
  name,
}: {
  event: EmailEvent
  links: EmailLinks
  name: string
}) {
  const { t } = links
  const title = t('confirmation.subject', { name: event.name })
  const first = name.trim().split(' ')[0]
  return (
    <EmailLayout preview={title} links={links} reason={t('reasonAttendee')}>
      <Heading as="h1" style={s.h1}>
        {title}
      </Heading>
      <Text style={s.p}>
        {first ? t('confirmation.thanksNamed', { first }) : t('confirmation.thanks')}
      </Text>
      <EventCard event={event} t={t} />
      {event.hasGuide ? <Text style={s.p}>{t('confirmation.guide')}</Text> : null}
      <EventActions event={event} links={links} />
    </EmailLayout>
  )
}

export function SubscribeConfirmation({ event, links }: { event: EmailEvent; links: EmailLinks }) {
  const { t } = links
  const title = t('subscribe.subject', { name: event.name })
  return (
    <EmailLayout preview={title} links={links} reason={t('reasonSubscriber')}>
      <Heading as="h1" style={s.h1}>
        {title}
      </Heading>
      <Text style={s.p}>{t('subscribe.body')}</Text>
      <EventCard event={event} t={t} />
      <EventActions event={event} links={links} />
    </EmailLayout>
  )
}

export const reminderSubject = (t: EmailText, days: 14 | 2, name: string) =>
  days === 14 ? t('reminder.subject14', { name }) : t('reminder.subject2', { name })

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
  const { t } = links
  const title = reminderSubject(t, days, event.name)
  return (
    <EmailLayout preview={title} links={links} reason={reasonFor(t, audience)}>
      <Heading as="h1" style={s.h1}>
        {title}
      </Heading>
      <Text style={s.p}>{days === 14 ? t('reminder.body14') : t('reminder.body2')}</Text>
      <EventCard event={event} t={t} />
      <EventActions event={event} links={links} />
    </EmailLayout>
  )
}

/** One changed detail, already in the recipient's language. */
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
  /** "Dates confirmed", "Date change", "Location update", "Cancelled" (translated) */
  title: string
  changes: EventChange[]
  audience: Audience
}) {
  const { t } = links
  const heading = t('update.subject', { title, name: event.name })
  return (
    <EmailLayout preview={heading} links={links} reason={reasonFor(t, audience)}>
      <Heading as="h1" style={s.h1}>
        {heading}
      </Heading>
      <Text style={s.p}>
        {event.cancelled ? t('update.cancelledBody') : t('update.updatedBody')}
      </Text>
      {changes.map((c) => (
        <Text key={c.label} style={{ ...s.p, margin: '0 0 8px' }}>
          <strong>{c.label}:</strong>{' '}
          {c.from ? <span style={{ textDecoration: 'line-through' }}>{c.from}</span> : null}
          {c.from ? ' → ' : ''}
          {c.to}
        </Text>
      ))}
      <EventCard event={event} t={t} />
      <EventActions event={event} links={links} />
    </EmailLayout>
  )
}
