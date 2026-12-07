'use server'

/**
 * Visitor server actions (spec §7a, §7b, §7c). Every input is re-validated with the
 * same Zod schemas as the forms. A filled honeypot (`website`) silently "succeeds".
 * Confirmation emails go out after the response (§7d).
 *
 * Each action gets the site (`locale`) it was used on: RSVPs and alert sign-ups keep
 * it, so their emails use that site's wording and links. Errors are message keys
 * (messages `errors`), shown in the site's wording by the browser.
 */
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import type { RequiredDataFromCollectionSlug } from 'payload'

import { MONTH_SLUGS } from '@/data/options'
import { getDeviceState, getEventGoingSummary } from '@/lib/attendance'
import { getPayloadClient } from '@/lib/cms'
import { runAfterResponse, sendConfirmation, sendSubscribeConfirmation } from '@/lib/email'
import { isAvailableIn } from '@/lib/availability'
import {
  ALERT_CONSENT_VERSION,
  OPT_IN_CONSENT_VERSION,
  countryCode,
  needsExpressConsent,
} from '@/lib/consent'
import { isUniqueError } from '@/lib/unique-error'
import { monthIndex } from '@/lib/dates'
import { DEFAULT_LOCALE, LOCALE_CODES, countryOf, isLocale, type Locale } from '@/lib/locales'
import { idsForSlug } from '@/lib/locale-pages'
import { routesFor } from '@/lib/routes'
import type { DeviceState, GoingSummary } from '@/lib/types'
import { cancelSchema, profileSchema, subscribeSchema } from '@/lib/validators'
import {
  getDeviceVisitors,
  getVisitorIds,
  newToken,
  rememberVisitor,
  setVisitorIds,
} from '@/lib/visitor'
import type { Event as EventDoc } from '@/payload-types'

export type ActionResult<T = object> =
  ({ ok: true } & T) | { ok: false; error: string; needProfile?: boolean }

/** Error keys (messages `errors`). */
const GENERIC = 'generic'
const EVENT_GONE = 'eventGone'

/** The site an action came from; anything unexpected counts as the US site. */
const siteOf = (v: unknown): Locale => (isLocale(v) ? v : DEFAULT_LOCALE)
const EMPTY_DEVICE: DeviceState = { going: [], goingBy: {}, emails: [], sites: {} }

const idOf = (v: unknown): number =>
  Number(v && typeof v === 'object' && 'id' in v ? (v as { id: unknown }).id : v)

/** Going state for the emails on this device (after the cookie was updated: pass `ids`). */
async function deviceState(ids?: number[]): Promise<DeviceState> {
  const { going, goingBy, emails, sites } = await getDeviceState(await getDeviceVisitors(ids))
  return { going, goingBy, emails, sites }
}

/** Published event by id, with its place and segment slugs for revalidation. */
async function publishedEvent(eventId: unknown): Promise<EventDoc | null> {
  const id = Number(eventId)
  if (!Number.isInteger(id) || id <= 0) return null
  const payload = await getPayloadClient()
  const found = await payload.find({
    collection: 'events',
    where: { and: [{ id: { equals: id } }, { _status: { equals: 'published' } }] },
    depth: 1,
    limit: 1,
    draft: false,
  })
  return found.docs[0] ?? null
}

/**
 * Pages that show going state or counts for this event (spec §7a step 2), on each
 * site that lists it, with that locale's slugs. Paths are the route files'
 * (/us/events/x, /ca/states/x): the proxy rewrites the public URLs onto them.
 */
async function revalidateEventPages(e: EventDoc) {
  const slugOf = (v: unknown) => (v && typeof v === 'object' && 'slug' in v ? String(v.slug) : null)
  const routes = routesFor(DEFAULT_LOCALE)
  const payload = await getPayloadClient()
  for (const locale of LOCALE_CODES) {
    if (!isAvailableIn(e.availableIn, countryOf(locale))) continue
    const doc =
      locale === DEFAULT_LOCALE
        ? e
        : await payload
            .findByID({ collection: 'events', id: e.id, locale, depth: 1, draft: false })
            .catch(() => null)
    if (!doc) continue
    const paths = [
      routes.event(doc.slug ?? ''),
      routes.calendar(),
      routes.myEvents(),
      routes.events(),
      routes.home(),
      routes.month(MONTH_SLUGS[monthIndex(doc.startDate.slice(0, 10))]),
    ]
    const seg = slugOf(doc.segment)
    const reg = slugOf(doc.region)
    const city = slugOf(doc.city)
    if (seg) paths.push(routes.segment(seg))
    if (reg) paths.push(routes.region(reg))
    if (city) paths.push(routes.city(city))
    for (const p of paths) revalidatePath(`/${locale}${p === '/' ? '' : p}`)
  }
}

/**
 * Creates or updates the visitor by (lowercase) email, one record per email, and adds
 * it to this device's `visitor_id` cookie list.
 *
 * Email opt-in: a profile typed in the popup sets it. On the Canada site the box
 * starts unticked and ticking it is CASL consent (time, IP country, wording stored).
 * `restore` re-sends a profile saved in this browser (no form shown), so it never
 * changes the stored opt-in: a stale copy can't undo an unsubscribe or count as
 * Canada consent.
 */
async function upsertVisitor(
  raw: unknown,
  { locale, restore = false }: { locale: Locale; restore?: boolean },
): Promise<ActionResult<{ visitorId: number; email: string; deviceIds: number[] }>> {
  const parsed = profileSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? GENERIC }
  const p = parsed.data
  const payload = await getPayloadClient()

  // The dialog sends the segment's slug on the site it was filled in on (any locale).
  let mainSegment: number | null = null
  if (p.mainSegment) {
    const [id] = await idsForSlug('segments', p.mainSegment)
    mainSegment = id ? Number(id) : null
  }

  const existing = (
    await payload.find({
      collection: 'visitors',
      where: { email: { equals: p.email } },
      limit: 1,
      depth: 0,
    })
  ).docs[0]
  const express = needsExpressConsent(locale)
  // A restored copy keeps the stored choice; with nothing stored, Canada stays opted out.
  const optIn = restore
    ? existing
      ? Boolean(existing.emailOptIn)
      : p.emailOptIn && !express
    : p.emailOptIn
  const now = new Date().toISOString()
  const data: RequiredDataFromCollectionSlug<'visitors'> = {
    email: p.email,
    fullName: p.fullName,
    company: p.company,
    role: p.role,
    fieldEmployees: p.fieldEmployees,
    mainSegment,
    emailOptIn: optIn,
    // Record when they opted in (keep the first opt-in date).
    optInAt: optIn ? (existing?.optInAt ?? now) : null,
    unsubscribeToken: existing?.unsubscribeToken || newToken(),
    // Opting in again re-enables email after an unsubscribe (not after a bounce).
    emailStatus:
      !restore && optIn && existing?.emailStatus === 'unsubscribed'
        ? 'ok'
        : (existing?.emailStatus ?? 'ok'),
    // Ticked on the Canada site: CASL consent. A new consent replaces the old one;
    // US saves keep whatever was stored.
    ...(express && optIn && !restore
      ? {
          optInConsentAt: now,
          optInConsentCountry: countryCode((await headers()).get('x-vercel-ip-country')),
          optInConsentWording: OPT_IN_CONSENT_VERSION,
        }
      : {}),
  }
  const visitor = existing
    ? await payload.update({ collection: 'visitors', id: existing.id, data, depth: 0 })
    : await payload.create({ collection: 'visitors', data, depth: 0 })

  // Link earlier event subscriptions made with this email.
  await payload.update({
    collection: 'event-subscriptions',
    where: { and: [{ email: { equals: p.email } }, { visitor: { exists: false } }] },
    data: { visitor: visitor.id },
    depth: 0,
  })

  const deviceIds = await rememberVisitor(visitor.id)
  return { ok: true, visitorId: visitor.id, email: visitor.email, deviceIds }
}

/** Save the "Tell us who you are" profile (before a going pick or guide download). */
export async function saveProfile(input: {
  profile: unknown
  website?: string
  locale?: string
  /** Re-sending a profile saved in this browser (no form was shown). */
  restore?: boolean
}): Promise<ActionResult> {
  if (input.website) return { ok: true }
  try {
    const res = await upsertVisitor(input.profile, {
      locale: siteOf(input.locale),
      restore: input.restore === true,
    })
    return res.ok ? { ok: true } : res
  } catch (err) {
    console.error('saveProfile failed', err)
    return { ok: false, error: GENERIC }
  }
}

type GoingResult = ActionResult<DeviceState & { summary: GoingSummary; already?: string }>

/**
 * "I'm going", always submitted from the RSVP popup: the RSVP belongs to the email
 * typed there. If that email is already going, nothing is created and `already`
 * holds the email ("You're already going with …").
 */
export async function markGoing(input: {
  eventId: string
  profile?: unknown
  website?: string
  locale?: string
}): Promise<GoingResult> {
  if (input.website) return { ok: true, ...EMPTY_DEVICE, summary: emptySummary() }
  try {
    const event = await publishedEvent(input.eventId)
    if (!event) return { ok: false, error: EVENT_GONE }
    if (!input.profile) return { ok: false, error: 'needProfile', needProfile: true }

    const res = await upsertVisitor(input.profile, { locale: siteOf(input.locale) })
    if (!res.ok) return res
    const { visitorId, email, deviceIds } = res

    const payload = await getPayloadClient()
    const existing = await payload.find({
      collection: 'rsvps',
      where: { and: [{ visitor: { equals: visitorId } }, { event: { equals: event.id } }] },
      limit: 1,
      depth: 0,
    })
    let already = existing.docs.length > 0
    if (!already) {
      try {
        await payload.create({
          collection: 'rsvps',
          data: { visitor: visitorId, event: event.id, locale: siteOf(input.locale) },
        })
        // New RSVP: confirmation email to this email only (skipped unless it opted in).
        await runAfterResponse(() => sendConfirmation(visitorId, event.id, siteOf(input.locale)))
      } catch (err) {
        // A double click can race the unique (visitor, event) index: already saved.
        if (!isUniqueError(err)) throw err
        already = true
      }
    }
    if (!already) await revalidateEventPages(event)
    return {
      ok: true,
      ...(await deviceState(deviceIds)),
      summary: await getEventGoingSummary(event.id),
      ...(already ? { already: email } : {}),
    }
  } catch (err) {
    console.error('markGoing failed', err)
    return { ok: false, error: GENERIC }
  }
}

/**
 * "Remove from My events" (after the confirm dialog), for one email on this device.
 * `visitorId` picks the email; without it, the only device email going is used.
 * Deletes that RSVP, which also stops its reminders and update emails (a separate
 * alert subscription is untouched), and records the reason. Returns the
 * cancellation id so the toast's Undo can restore the RSVP.
 */
export async function removeGoing(input: {
  eventId: string
  visitorId?: string | null
  reason: unknown
  note?: unknown
}): Promise<ActionResult<DeviceState & { summary: GoingSummary; cancellationId: number | null }>> {
  const parsed = cancelSchema.safeParse({ reason: input.reason, note: input.note })
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? GENERIC }
  try {
    const ids = await getVisitorIds()
    const id = Number(input.eventId)
    if (!ids.length || !Number.isInteger(id) || id <= 0)
      return { ok: true, ...EMPTY_DEVICE, summary: emptySummary(), cancellationId: null }
    const payload = await getPayloadClient()

    // Only an email that belongs to this device.
    let target = Number(input.visitorId)
    if (!ids.includes(target)) {
      const mine = await payload.find({
        collection: 'rsvps',
        where: { and: [{ visitor: { in: ids } }, { event: { equals: id } }] },
        limit: 2,
        depth: 0,
        select: { visitor: true },
      })
      if (mine.docs.length > 1) return { ok: false, error: 'chooseEmail' }
      target = mine.docs.length ? idOf(mine.docs[0].visitor) : NaN
    }

    const event = await publishedEvent(id)
    const removed = Number.isInteger(target)
      ? await payload.delete({
          collection: 'rsvps',
          where: { and: [{ visitor: { equals: target } }, { event: { equals: id } }] },
          depth: 0,
        })
      : { docs: [] }
    // Only record a cancellation when there was an RSVP to remove (not on a repeat click).
    const cancellation = removed.docs.length
      ? await payload.create({
          collection: 'rsvp-cancellations',
          data: {
            visitor: target,
            event: id,
            eventName: event?.name ?? null,
            reason: parsed.data.reason,
            note: parsed.data.note || null,
            cancelledAt: new Date().toISOString(),
          },
          depth: 0,
        })
      : null
    if (event && removed.docs.length) await revalidateEventPages(event)
    return {
      ok: true,
      ...(await deviceState(ids)),
      summary: await getEventGoingSummary(id),
      cancellationId: cancellation?.id ?? null,
    }
  } catch (err) {
    console.error('removeGoing failed', err)
    return { ok: false, error: GENERIC }
  }
}

/**
 * Undo in the "Removed from your events" toast: restores that email's RSVP (no new
 * confirmation email) and deletes the cancellation record.
 */
export async function restoreGoing(input: {
  eventId: string
  cancellationId: number
  locale?: string
}): Promise<GoingResult> {
  try {
    const ids = await getVisitorIds()
    if (!ids.length) return { ok: false, error: GENERIC, needProfile: true }
    const event = await publishedEvent(input.eventId)
    if (!event) return { ok: false, error: EVENT_GONE }
    const payload = await getPayloadClient()
    // Only this device's own cancellation for this event.
    const removed = await payload.delete({
      collection: 'rsvp-cancellations',
      where: {
        and: [
          { id: { equals: Number(input.cancellationId) || 0 } },
          { visitor: { in: ids } },
          { event: { equals: event.id } },
        ],
      },
      depth: 0,
    })
    const visitorId = removed.docs.length ? idOf(removed.docs[0].visitor) : null
    if (visitorId === null) return { ok: false, error: GENERIC }
    try {
      await payload.create({
        collection: 'rsvps',
        data: { visitor: visitorId, event: event.id, locale: siteOf(input.locale) },
      })
    } catch (err) {
      if (!isUniqueError(err)) throw err
    }
    await revalidateEventPages(event)
    return {
      ok: true,
      ...(await deviceState(ids)),
      summary: await getEventGoingSummary(event.id),
    }
  } catch (err) {
    console.error('restoreGoing failed', err)
    return { ok: false, error: GENERIC }
  }
}

/**
 * "Forget this device" (My events): clears the cookie only. The RSVPs, the visitor
 * records and their emails stay as they are.
 */
export async function forgetDevice(): Promise<ActionResult> {
  try {
    await setVisitorIds([])
    return { ok: true }
  } catch (err) {
    console.error('forgetDevice failed', err)
    return { ok: false, error: GENERIC }
  }
}

/**
 * "Get updates about this event" (§7c). Returns a token that turns the alert off.
 * On the Canada site the CASL consent box must be ticked; the consent (time, IP
 * country, wording version) is stored with the subscription.
 */
export async function subscribeToEvent(input: {
  eventId: string
  email: string
  website?: string
  locale?: string
  consent?: boolean
}): Promise<ActionResult<{ token: string }>> {
  if (input.website) return { ok: true, token: '' }
  const locale = siteOf(input.locale)
  const parsed = subscribeSchema.safeParse({ email: input.email, consent: input.consent === true })
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? GENERIC }
  const consentNeeded = needsExpressConsent(locale)
  if (consentNeeded && !parsed.data.consent) return { ok: false, error: 'consent' }
  try {
    const event = await publishedEvent(input.eventId)
    if (!event) return { ok: false, error: EVENT_GONE }
    const email = parsed.data.email
    const payload = await getPayloadClient()
    const visitor = (
      await payload.find({
        collection: 'visitors',
        where: { email: { equals: email } },
        limit: 1,
        depth: 0,
      })
    ).docs[0]
    const existing = (
      await payload.find({
        collection: 'event-subscriptions',
        where: { and: [{ email: { equals: email } }, { event: { equals: event.id } }] },
        limit: 1,
        depth: 0,
      })
    ).docs[0]
    const token = existing?.unsubscribeToken || newToken()
    const data = {
      email,
      event: event.id,
      visitor: visitor?.id ?? null,
      active: true,
      unsubscribeToken: token,
      locale,
      // A new consent replaces the old one; US sign-ups keep whatever was stored.
      ...(consentNeeded
        ? {
            consentAt: new Date().toISOString(),
            consentCountry: countryCode((await headers()).get('x-vercel-ip-country')),
            consentWording: ALERT_CONSENT_VERSION,
          }
        : {}),
    }
    const saved = existing
      ? await payload.update({ collection: 'event-subscriptions', id: existing.id, data, depth: 0 })
      : await payload.create({ collection: 'event-subscriptions', data, depth: 0 })
    // The email log stops a second confirmation if they turn alerts off and on again.
    if (!existing?.active) await runAfterResponse(() => sendSubscribeConfirmation(saved.id))
    return { ok: true, token }
  } catch (err) {
    console.error('subscribeToEvent failed', err)
    return { ok: false, error: GENERIC }
  }
}

/** "Turn off alerts": needs the token returned when subscribing. */
export async function unsubscribeFromEvent(input: {
  eventId: string
  token: string
}): Promise<ActionResult> {
  try {
    if (!input.token) return { ok: true }
    const payload = await getPayloadClient()
    await payload.update({
      collection: 'event-subscriptions',
      where: {
        and: [
          { unsubscribeToken: { equals: input.token } },
          { event: { equals: Number(input.eventId) || 0 } },
        ],
      },
      data: { active: false },
      depth: 0,
    })
    return { ok: true }
  } catch (err) {
    console.error('unsubscribeFromEvent failed', err)
    return { ok: false, error: GENERIC }
  }
}

function emptySummary(): GoingSummary {
  return { total: 0, byRole: {} as GoingSummary['byRole'] }
}
