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
 *   Preview and development deploys on Vercel send nothing without it.
 * - Locale: each email uses its recipient's site (the RSVP's or subscription's
 *   locale) for its text, dates, event name, links and footer.
 */
import { render } from '@react-email/components'
import type { Payload } from 'payload'
import type { ReactElement } from 'react'

import type {
  DayRange,
  EventUpdateInfo,
  NeutralChange,
  Place,
} from '@/collections/eventUpdateHooks'
import type { EmailEvent, EmailLinks } from '@/emails/Layout'
import {
  Confirmation,
  EventUpdate,
  Reminder,
  SubscribeConfirmation,
  reminderSubject,
  type EventChange,
} from '@/emails/templates'
import { emailText, type EmailText } from '@/emails/text'
import type { City, EmailLog, Event as EventDoc, Region, Visitor } from '@/payload-types'

import { isAvailableIn } from './availability'
import { getPayloadClient } from './cms'
import { range } from './dates'
import { eventGuide } from './event-guide'
import { DEFAULT_LOCALE, countryOf, isLocale, langOf, otherLocale, type Locale } from './locales'
import { routesFor } from './routes'
import { PRIVACY_SLUG } from './site-pages'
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

const localeOf = (v: unknown): Locale => (isLocale(v) ? v : DEFAULT_LOCALE)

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

/**
 * The event as `locale`'s email shows it: dates in that site's format, name, city
 * and links from `linkLocale`'s site (the site the links open; `doc` is read in it).
 */
export async function emailEventFromDoc(
  payload: Payload,
  doc: EventDoc,
  locale: Locale = DEFAULT_LOCALE,
  linkLocale: Locale = locale,
): Promise<EmailEvent> {
  const t = emailText(locale)
  // City and state can be to be announced.
  const city =
    doc.city == null
      ? null
      : typeof doc.city === 'object'
        ? (doc.city as City)
        : await payload.findByID({
            collection: 'cities',
            id: doc.city,
            depth: 0,
            locale: linkLocale,
          })
  const region =
    doc.region == null
      ? null
      : typeof doc.region === 'object'
        ? (doc.region as Region)
        : await payload.findByID({
            collection: 'regions',
            id: doc.region,
            depth: 0,
            locale: linkLocale,
          })
  const local = city ? [city.name, region?.code].filter(Boolean).join(', ') : region?.name
  const place = !local
    ? t('layout.locationTba')
    : region?.country === 'CA'
      ? t('layout.inCanada', { place: local })
      : local
  const start = doc.startDate?.slice(0, 10)
  const end = doc.endDate?.slice(0, 10)
  const note = doc.timingNote?.trim()
  const site = siteUrl()
  const slug = doc.slug ?? ''
  const icsQuery = linkLocale === DEFAULT_LOCALE ? '' : `?locale=${linkLocale}`
  return {
    name: doc.name ?? '',
    dates:
      start && end
        ? range({ startDate: start, endDate: end }, langOf(locale))
        : note
          ? t('layout.datesTbaNote', { note })
          : t('layout.datesTba'),
    where: doc.venue?.trim() ? `${doc.venue.trim()}, ${place}` : place,
    datesConfirmed: Boolean(doc.datesConfirmed),
    cancelled: doc.status === 'cancelled',
    eventUrl: `${site}${routesFor(linkLocale).event(slug)}`,
    websiteUrl: doc.websiteUrl?.trim() || null,
    hasGuide: hasEventGuide(doc),
    // No calendar file until the dates are announced.
    icsUrl: start && end ? `${site}/api/events/${encodeURIComponent(slug)}/ics${icsQuery}` : null,
  }
}

/** Does the event page show a guide button (Events → Event guide, file or link)? */
function hasEventGuide(doc: EventDoc): boolean {
  const file = doc.eventGuide?.file
  // The file may be an id (depth 0) or the media document (depth 1).
  const fileUrl = file == null ? null : typeof file === 'object' ? file.url : String(file)
  return eventGuide({ fileUrl, url: doc.eventGuide?.url }) !== null
}

async function loadEvent(eventId: number, locale: Locale): Promise<EventDoc | null> {
  const payload = await getPayloadClient()
  return payload
    .findByID({ collection: 'events', id: eventId, depth: 1, draft: false, locale })
    .catch(() => null)
}

/** The event for a recipient on `locale`'s site (null when it's gone). */
async function emailEventFor(eventId: number, locale: Locale): Promise<EmailEvent | null> {
  const payload = await getPayloadClient()
  let doc = await loadEvent(eventId, locale)
  if (!doc) return null
  let linkLocale = locale
  // Taken off this site since they signed up: link to the site that still lists it.
  if (!isAvailableIn(doc.availableIn, countryOf(locale))) {
    linkLocale = otherLocale(locale)
    doc = (await loadEvent(eventId, linkLocale)) ?? doc
  }
  return emailEventFromDoc(payload, doc, locale, linkLocale)
}

/** One `emailEventFor` per locale, shared by every recipient of a batch. */
function eventCache(eventId: number) {
  const cache = new Map<Locale, Promise<EmailEvent | null>>()
  return (locale: Locale) => {
    if (!cache.has(locale)) cache.set(locale, emailEventFor(eventId, locale))
    return cache.get(locale)!
  }
}

/* ---------------- sending ---------------- */

interface SendArgs {
  to: string
  visitorId?: number | null
  eventId: number
  type: EmailType
  changeKey?: string
  /** The recipient's site: text, links and footer follow it. */
  locale: Locale
  subject: (t: EmailText) => string
  unsubscribe: { kind: UnsubscribeKind; token: string }
  build: (links: EmailLinks) => ReactElement
  attendee?: boolean
}

/** Postal address (Site settings) and social links (Navigation & footer) for the email footer, per site. */
async function companyDetails(
  locale: Locale,
): Promise<Pick<EmailLinks, 'postalAddress' | 'social' | 'privacyUrl'>> {
  const payload = await getPayloadClient()
  const [settings, nav, privacy] = await Promise.all([
    payload.findGlobal({ slug: 'site-settings', depth: 0, locale }),
    payload.findGlobal({ slug: 'navigation', depth: 0, locale }),
    // The privacy policy, when it's published on the recipient's site.
    payload.find({
      collection: 'site-pages',
      depth: 0,
      limit: 1,
      locale,
      draft: false,
      where: {
        and: [
          { slug: { equals: PRIVACY_SLUG } },
          { _status: { equals: 'published' } },
          { availableIn: { in: [countryOf(locale)] } },
        ],
      },
    }),
  ])
  const page = privacy.docs[0]
  const privacyUrl = page?.slug ? `${siteUrl()}${routesFor(locale).page(page.slug)}` : null
  const postalAddress = addressLines(settings.postalAddress)
  if (!postalAddress.length) {
    console.warn(
      '[email] Site settings has no postal address; add it, every email footer needs one',
    )
  }
  return { postalAddress, social: socialLinks(socialUrls(nav.social)), privacyUrl }
}

type LogStatus = NonNullable<EmailLog['status']>
type SkipStatus = Extract<LogStatus, `skipped_${string}`>
const SKIPPED: SkipStatus[] = ['skipped_test', 'skipped_no_test_list', 'skipped_no_key']

/**
 * Writes this email's log row. The unique index (email + event + type + change)
 * rejects a second identical email. A skipped row holds that place too (so repeated
 * skips add nothing), but a real send later takes it over.
 * Returns the row id, or null when this email was already sent or skipped.
 */
async function claimLog(args: SendArgs, to: string, status: LogStatus): Promise<number | null> {
  const payload = await getPayloadClient()
  const key = {
    email: to,
    event: args.eventId,
    type: args.type,
    changeKey: args.changeKey ?? '',
  }
  const data = { ...key, visitor: args.visitorId ?? null, status, sentAt: new Date().toISOString() }
  try {
    return (await payload.create({ collection: 'email-log', data, depth: 0 })).id
  } catch (err) {
    if (!isUniqueError(err)) throw err
  }
  if (status !== 'sent') return null
  // Skipped before: send now, in that row (only one sender can take it over).
  const taken = await payload.update({
    collection: 'email-log',
    where: {
      and: [
        { email: { equals: key.email } },
        { event: { equals: key.event } },
        { type: { equals: key.type } },
        { changeKey: { equals: key.changeKey } },
        { status: { in: SKIPPED } },
      ],
    },
    data: { status: 'sent', sentAt: data.sentAt, visitor: data.visitor },
    depth: 0,
  })
  return taken.docs[0]?.id ?? null
}

/** Logs a send that was skipped on purpose, so it shows in the admin. */
async function logSkip(args: SendArgs, to: string, status: SkipStatus, why: string) {
  console.info(`[email] ${why}: skipped ${args.type}`)
  await claimLog(args, to, status).catch((err) =>
    console.error('[email] could not log a skipped send', err),
  )
  return 'skipped' as const
}

export async function sendTracked(args: SendArgs): Promise<SendResult> {
  const to = args.to.trim().toLowerCase()
  const allow = testRecipients()
  const vercelEnv = process.env.VERCEL_ENV
  if (!allow && vercelEnv && vercelEnv !== 'production') {
    return logSkip(
      args,
      to,
      'skipped_no_test_list',
      `${vercelEnv} deploy without EMAIL_TEST_RECIPIENTS`,
    )
  }
  if (allow && !allow.has(to)) {
    return logSkip(args, to, 'skipped_test', 'test mode, not a test recipient')
  }
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return logSkip(args, to, 'skipped_no_key', 'RESEND_API_KEY not set')

  const payload = await getPayloadClient()
  // Claim the send first: the unique index rejects a second identical email.
  const logId = await claimLog(args, to, 'sent')
  if (logId === null) return 'duplicate'

  const site = siteUrl()
  const routes = routesFor(args.locale)
  const t = emailText(args.locale)
  const home = routes.home()
  const links: EmailLinks = {
    t,
    lang: langOf(args.locale),
    siteUrl: site,
    homeUrl: home === '/' ? site : `${site}${home}`,
    unsubscribeUrl: unsubscribeUrl(args.unsubscribe.kind, args.unsubscribe.token, args.locale),
    myEventsUrl: args.attendee ? `${site}${routes.myEvents()}` : null,
    ...(await companyDetails(args.locale)),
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
        subject: args.subject(t),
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
  /** The site they RSVP'd or subscribed on. */
  locale: Locale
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
      locale: localeOf(r.locale),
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
      locale: localeOf(s.locale),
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

/** "You're going" confirmation (new RSVP, visitor opted in), on the RSVP's site. */
export async function sendConfirmation(
  visitorId: number,
  eventId: number,
  locale: Locale = DEFAULT_LOCALE,
): Promise<SendResult> {
  const payload = await getPayloadClient()
  const [visitor, event] = await Promise.all([
    payload.findByID({ collection: 'visitors', id: visitorId, depth: 0 }).catch(() => null),
    emailEventFor(eventId, locale),
  ])
  if (!visitor || !event || !canEmail(visitor)) return 'skipped'
  return sendTracked({
    to: visitor.email,
    visitorId,
    eventId,
    type: 'confirmation',
    locale,
    subject: (t) => t('confirmation.subject', { name: event.name }),
    unsubscribe: { kind: 'v', token: visitor.unsubscribeToken! },
    attendee: true,
    build: (links) => <Confirmation event={event} links={links} name={visitor.fullName} />,
  })
}

/** "Alerts are on" confirmation for an event subscription, on its site. */
export async function sendSubscribeConfirmation(subscriptionId: number): Promise<SendResult> {
  const payload = await getPayloadClient()
  const sub = await payload
    .findByID({ collection: 'event-subscriptions', id: subscriptionId, depth: 0 })
    .catch(() => null)
  if (!sub?.active || !sub.unsubscribeToken) return 'skipped'
  const eventId = idOf(sub.event)!
  const locale = localeOf(sub.locale)
  const event = await emailEventFor(eventId, locale)
  if (!event) return 'skipped'
  return sendTracked({
    to: sub.email,
    visitorId: idOf(sub.visitor),
    eventId,
    type: 'subscribe_confirm',
    locale,
    subject: (t) => t('subscribe.subject', { name: event.name }),
    unsubscribe: { kind: 's', token: sub.unsubscribeToken },
    build: (links) => <SubscribeConfirmation event={event} links={links} />,
  })
}

/** Reminder to everyone following one event (cron, 14 and 2 days before). */
export async function sendReminder(doc: EventDoc, days: 14 | 2) {
  const eventFor = eventCache(doc.id)
  const recipients = await recipientsForEvent(doc.id)
  return eachLimit(recipients, 4, async (r) => {
    const event = await eventFor(r.locale)
    if (!event) return 'skipped'
    return sendTracked({
      to: r.email,
      visitorId: r.visitorId,
      eventId: doc.id,
      type: days === 14 ? 'reminder_14d' : 'reminder_2d',
      locale: r.locale,
      subject: (t) => reminderSubject(t, days, event.name),
      unsubscribe: r.unsubscribe,
      attendee: r.audience === 'attendee',
      build: (links) => <Reminder event={event} links={links} days={days} audience={r.audience} />,
    })
  })
}

/** City names per locale, for the "Location" line of update emails. */
function cityNames() {
  const cache = new Map<string, Promise<string>>()
  return (id: number, locale: Locale) => {
    const key = `${locale}:${id}`
    if (!cache.has(key)) {
      cache.set(
        key,
        getPayloadClient()
          .then((p) => p.findByID({ collection: 'cities', id, depth: 0, locale }))
          .then((c) => c.name ?? '')
          .catch(() => ''),
      )
    }
    return cache.get(key)!
  }
}

/** Writes an update's changes in `locale`'s language. */
export async function changesIn(
  changes: NeutralChange[],
  locale: Locale,
  cityName: (id: number, locale: Locale) => Promise<string>,
): Promise<EventChange[]> {
  const t = emailText(locale)
  const lang = langOf(locale)
  const dates = (d: DayRange) =>
    d.startDate && d.endDate
      ? range({ startDate: d.startDate, endDate: d.endDate }, lang)
      : t('layout.datesTba')
  const place = async (p: Place) => {
    const city = p.cityId == null ? t('update.cityTba') : await cityName(p.cityId, locale)
    return p.venue ? `${p.venue}, ${city}` : city
  }
  return Promise.all(
    changes.map(async (c): Promise<EventChange> => {
      switch (c.key) {
        case 'status':
          return { label: t('update.labels.status'), from: '', to: t('update.statusCancelled') }
        case 'dates':
          return {
            label: t('update.labels.dates'),
            from: dates(c.from),
            to: dates(c.to),
          }
        case 'confirmed':
          return { label: t('update.labels.confirmed'), from: '', to: dates(c.to) }
        case 'location':
          return {
            label: t('update.labels.location'),
            from: await place(c.from),
            to: await place(c.to),
          }
      }
    }),
  )
}

/** Update email after a published event's dates, location or status change. */
export async function sendEventUpdate(eventId: number, update: EventUpdateInfo) {
  const eventFor = eventCache(eventId)
  const cityName = cityNames()
  const changesFor = new Map<Locale, Promise<EventChange[]>>()
  const titleOf = (t: EmailText) => t(`update.titles.${update.kind}`)
  const recipients = await recipientsForEvent(eventId)
  return eachLimit(recipients, 4, async (r) => {
    const event = await eventFor(r.locale)
    if (!event) return 'skipped'
    if (!changesFor.has(r.locale)) {
      changesFor.set(r.locale, changesIn(update.changes, r.locale, cityName))
    }
    const changes = await changesFor.get(r.locale)!
    return sendTracked({
      to: r.email,
      visitorId: r.visitorId,
      eventId,
      type: 'update',
      changeKey: update.changeKey,
      locale: r.locale,
      subject: (t) => t('update.subject', { title: titleOf(t), name: event.name }),
      unsubscribe: r.unsubscribe,
      attendee: r.audience === 'attendee',
      build: (links) => (
        <EventUpdate
          event={event}
          links={links}
          title={titleOf(links.t)}
          changes={changes}
          audience={r.audience}
        />
      ),
    })
  })
}
