import 'server-only'

/**
 * Transactional email (spec §7d) through the Resend API.
 *
 * - Every send first writes an `email-log` row; its unique index (email + event +
 *   type + changeKey) makes a second send of the same email impossible.
 * - Recipients: visitors who are going (opted in, emailStatus ok) plus active event
 *   subscribers, deduplicated by email.
 * - Test mode: when EMAIL_TEST_RECIPIENTS is set, only those addresses receive email
 *   (needed while sending from onboarding@resend.dev before the domain is verified).
 */
import { render } from '@react-email/components'
import type { Payload } from 'payload'
import type { ReactElement } from 'react'

import type { EmailEvent, EmailLinks } from '@/emails/Layout'
import {
  Confirmation,
  EventUpdate,
  Reminder,
  SubscribeConfirmation,
  type EventChange,
} from '@/emails/templates'
import type { City, Event as EventDoc, Region, Visitor } from '@/payload-types'

import { getPayloadClient } from './cms'
import { datesTba, range } from './dates'
import { siteUrl } from './site-url'
import { isUniqueError } from './unique-error'
import { oneClickUrl, unsubscribeUrl, type UnsubscribeKind } from './unsubscribe'
import { addressLines, socialLinks, socialUrls } from '@/lib/social'

export type EmailType =
  'confirmation' | 'reminder_14d' | 'reminder_2d' | 'update' | 'subscribe_confirm'

type SendResult = 'sent' | 'duplicate' | 'skipped' | 'failed'

const idOf = (v: unknown): number | null =>
  v == null
    ? null
    : Number(typeof v === 'object' && 'id' in (v as object) ? (v as { id: unknown }).id : v)

function testRecipients(): Set<string> | null {
  const raw = process.env.EMAIL_TEST_RECIPIENTS?.trim()
  if (!raw) return null
  return new Set(
    raw
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  )
}

function fromAddress(): string {
  const from = process.env.EMAIL_FROM || 'onboarding@resend.dev'
  return from.includes('<') ? from : `Construction Owners Events <${from}>`
}

/** Runs work after the response when inside a Next request; otherwise right away. */
export async function runAfterResponse(task: () => Promise<unknown>) {
  const safe = () => task().catch((err) => console.error('[email] background task failed', err))
  try {
    const { after } = await import('next/server')
    after(safe)
  } catch {
    await safe()
  }
}

/* ---------------- event details for templates ---------------- */

export async function emailEventFromDoc(payload: Payload, doc: EventDoc): Promise<EmailEvent> {
  // City and state can be to be announced.
  const city =
    doc.city == null
      ? null
      : typeof doc.city === 'object'
        ? (doc.city as City)
        : await payload.findByID({ collection: 'cities', id: doc.city, depth: 0 })
  const region =
    doc.region == null
      ? null
      : typeof doc.region === 'object'
        ? (doc.region as Region)
        : await payload.findByID({ collection: 'regions', id: doc.region, depth: 0 })
  const canada = region?.country === 'CA' ? ', Canada' : ''
  const place = city
    ? `${city.name}${region ? `, ${region.code}` : ''}${canada}`
    : region
      ? `${region.name}${canada}`
      : 'Location to be announced'
  const start = doc.startDate?.slice(0, 10)
  const end = doc.endDate?.slice(0, 10)
  const site = siteUrl()
  return {
    name: doc.name,
    dates:
      start && end
        ? range({ startDate: start, endDate: end })
        : datesTba({ timingNote: doc.timingNote }),
    where: doc.venue?.trim() ? `${doc.venue.trim()}, ${place}` : place,
    datesConfirmed: Boolean(doc.datesConfirmed),
    cancelled: doc.status === 'cancelled',
    eventUrl: `${site}/events/${doc.slug}`,
    websiteUrl: doc.websiteUrl?.trim() || null,
    icsUrl: start && end ? `${site}/api/events/${doc.slug}/ics` : null,
  }
}

/* ---------------- sending ---------------- */

interface SendArgs {
  to: string
  visitorId?: number | null
  eventId: number
  type: EmailType
  changeKey?: string
  subject: string
  unsubscribe: { kind: UnsubscribeKind; token: string }
  build: (links: EmailLinks) => ReactElement
  attendee?: boolean
}

/** Postal address and social links for the email footer (Site settings). */
async function companyDetails(): Promise<Pick<EmailLinks, 'postalAddress' | 'social'>> {
  const payload = await getPayloadClient()
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
  const postalAddress = addressLines(settings.postalAddress)
  if (!postalAddress.length) {
    console.warn(
      '[email] Site settings has no postal address; add it, every email footer needs one',
    )
  }
  return { postalAddress, social: socialLinks(socialUrls(settings.social)) }
}

export async function sendTracked(args: SendArgs): Promise<SendResult> {
  const to = args.to.trim().toLowerCase()
  const allow = testRecipients()
  if (allow && !allow.has(to)) {
    console.info(`[email] test mode: skipped ${args.type} to a non-test recipient`)
    return 'skipped'
  }
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    console.info(`[email] RESEND_API_KEY not set: skipped ${args.type}`)
    return 'skipped'
  }

  const payload = await getPayloadClient()
  // Claim the send first: the unique index rejects a second identical email.
  let logId: number
  try {
    const log = await payload.create({
      collection: 'email-log',
      data: {
        email: to,
        visitor: args.visitorId ?? null,
        event: args.eventId,
        type: args.type,
        changeKey: args.changeKey ?? '',
        status: 'sent',
        sentAt: new Date().toISOString(),
      },
      depth: 0,
    })
    logId = log.id
  } catch (err) {
    if (isUniqueError(err)) return 'duplicate'
    throw err
  }

  const site = siteUrl()
  const company = await companyDetails()
  const links: EmailLinks = {
    siteUrl: site,
    unsubscribeUrl: unsubscribeUrl(args.unsubscribe.kind, args.unsubscribe.token),
    myEventsUrl: args.attendee ? `${site}/my-events` : null,
    ...company,
  }
  const element = args.build(links)
  try {
    const [html, text] = await Promise.all([render(element), render(element, { plainText: true })])
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: fromAddress(),
        to: [to],
        subject: args.subject,
        html,
        text,
        headers: {
          'List-Unsubscribe': `<${oneClickUrl(args.unsubscribe.kind, args.unsubscribe.token)}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
        tags: [{ name: 'type', value: args.type }],
      }),
    })
    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string }
    if (!res.ok || !body.id) throw new Error(`Resend ${res.status}: ${body.message ?? 'no id'}`)
    await payload.update({
      collection: 'email-log',
      id: logId,
      data: { resendId: body.id },
      depth: 0,
    })
    return 'sent'
  } catch (err) {
    // Release the claim so a later run can retry.
    await payload.delete({ collection: 'email-log', id: logId }).catch(() => null)
    console.error(`[email] ${args.type} failed`, err)
    return 'failed'
  }
}

/* ---------------- recipients ---------------- */

export interface Recipient {
  email: string
  visitorId: number | null
  name: string
  audience: 'attendee' | 'subscriber'
  unsubscribe: { kind: UnsubscribeKind; token: string }
}

const canEmail = (v: Pick<Visitor, 'emailOptIn' | 'emailStatus' | 'unsubscribeToken'>) =>
  Boolean(v.emailOptIn) && v.emailStatus === 'ok' && Boolean(v.unsubscribeToken)

export async function recipientsForEvent(eventId: number): Promise<Recipient[]> {
  const payload = await getPayloadClient()
  const [rsvps, subs] = await Promise.all([
    payload.find({
      collection: 'rsvps',
      where: { event: { equals: eventId } },
      pagination: false,
      depth: 1,
      populate: {
        visitors: {
          email: true,
          fullName: true,
          emailOptIn: true,
          emailStatus: true,
          unsubscribeToken: true,
        },
      },
    }),
    payload.find({
      collection: 'event-subscriptions',
      where: { and: [{ event: { equals: eventId } }, { active: { equals: true } }] },
      pagination: false,
      depth: 1,
      populate: { visitors: { emailStatus: true } },
    }),
  ])
  const out = new Map<string, Recipient>()
  for (const r of rsvps.docs) {
    const v = r.visitor
    if (!v || typeof v !== 'object' || !canEmail(v)) continue
    out.set(v.email, {
      email: v.email,
      visitorId: v.id,
      name: v.fullName,
      audience: 'attendee',
      unsubscribe: { kind: 'v', token: v.unsubscribeToken! },
    })
  }
  for (const s of subs.docs) {
    if (out.has(s.email) || !s.unsubscribeToken) continue
    const v = s.visitor
    if (v && typeof v === 'object' && v.emailStatus && v.emailStatus !== 'ok') continue
    out.set(s.email, {
      email: s.email,
      visitorId: idOf(s.visitor),
      name: '',
      audience: 'subscriber',
      unsubscribe: { kind: 's', token: s.unsubscribeToken },
    })
  }
  return [...out.values()]
}

/** Runs `fn` over items with a small concurrency limit. */
async function eachLimit<T>(items: T[], limit: number, fn: (item: T) => Promise<SendResult>) {
  const tally: Record<SendResult, number> = { sent: 0, duplicate: 0, skipped: 0, failed: 0 }
  let i = 0
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const item = items[i++]
        tally[await fn(item)]++
      }
    }),
  )
  return tally
}

/* ---------------- the four emails ---------------- */

async function loadEvent(eventId: number): Promise<EventDoc | null> {
  const payload = await getPayloadClient()
  return payload
    .findByID({ collection: 'events', id: eventId, depth: 1, draft: false })
    .catch(() => null)
}

/** "You're going" confirmation (new RSVP, visitor opted in). */
export async function sendConfirmation(visitorId: number, eventId: number): Promise<SendResult> {
  const payload = await getPayloadClient()
  const [visitor, doc] = await Promise.all([
    payload.findByID({ collection: 'visitors', id: visitorId, depth: 0 }).catch(() => null),
    loadEvent(eventId),
  ])
  if (!visitor || !doc || !canEmail(visitor)) return 'skipped'
  const event = await emailEventFromDoc(payload, doc)
  return sendTracked({
    to: visitor.email,
    visitorId,
    eventId,
    type: 'confirmation',
    subject: `You’re going to ${doc.name}`,
    unsubscribe: { kind: 'v', token: visitor.unsubscribeToken! },
    attendee: true,
    build: (links) => <Confirmation event={event} links={links} name={visitor.fullName} />,
  })
}

/** "Alerts are on" confirmation for an event subscription. */
export async function sendSubscribeConfirmation(subscriptionId: number): Promise<SendResult> {
  const payload = await getPayloadClient()
  const sub = await payload
    .findByID({ collection: 'event-subscriptions', id: subscriptionId, depth: 0 })
    .catch(() => null)
  if (!sub?.active || !sub.unsubscribeToken) return 'skipped'
  const eventId = idOf(sub.event)!
  const doc = await loadEvent(eventId)
  if (!doc) return 'skipped'
  const event = await emailEventFromDoc(payload, doc)
  return sendTracked({
    to: sub.email,
    visitorId: idOf(sub.visitor),
    eventId,
    type: 'subscribe_confirm',
    subject: `Alerts are on for ${doc.name}`,
    unsubscribe: { kind: 's', token: sub.unsubscribeToken },
    build: (links) => <SubscribeConfirmation event={event} links={links} />,
  })
}

/** Reminder to everyone following one event (cron, 14 and 2 days before). */
export async function sendReminder(doc: EventDoc, days: 14 | 2) {
  const payload = await getPayloadClient()
  const event = await emailEventFromDoc(payload, doc)
  const recipients = await recipientsForEvent(doc.id)
  const when = days === 14 ? 'in two weeks' : 'in two days'
  return eachLimit(recipients, 4, (r) =>
    sendTracked({
      to: r.email,
      visitorId: r.visitorId,
      eventId: doc.id,
      type: days === 14 ? 'reminder_14d' : 'reminder_2d',
      subject: `${doc.name} starts ${when}`,
      unsubscribe: r.unsubscribe,
      attendee: r.audience === 'attendee',
      build: (links) => <Reminder event={event} links={links} days={days} audience={r.audience} />,
    }),
  )
}

/** Update email after a published event's dates, location or status change. */
export async function sendEventUpdate(
  doc: EventDoc,
  update: { title: string; changes: EventChange[]; changeKey: string },
) {
  const payload = await getPayloadClient()
  const event = await emailEventFromDoc(payload, doc)
  const recipients = await recipientsForEvent(doc.id)
  return eachLimit(recipients, 4, (r) =>
    sendTracked({
      to: r.email,
      visitorId: r.visitorId,
      eventId: doc.id,
      type: 'update',
      changeKey: update.changeKey,
      subject: `${update.title}: ${doc.name}`,
      unsubscribe: r.unsubscribe,
      attendee: r.audience === 'attendee',
      build: (links) => (
        <EventUpdate
          event={event}
          links={links}
          title={update.title}
          changes={update.changes}
          audience={r.audience}
        />
      ),
    }),
  )
}
