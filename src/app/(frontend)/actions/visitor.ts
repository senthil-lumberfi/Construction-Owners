'use server'

/**
 * Visitor server actions (spec §7a, §7b, §7c). Every input is re-validated with the
 * same Zod schemas as the forms. A filled honeypot (`website`) silently "succeeds".
 * Confirmation emails go out after the response (§7d).
 */
import { revalidatePath } from 'next/cache'
import type { RequiredDataFromCollectionSlug } from 'payload'

import { MONTH_SLUGS } from '@/data/options'
import { getEventGoingSummary, getRsvpEventIds } from '@/lib/attendance'
import { getPayloadClient } from '@/lib/cms'
import { runAfterResponse, sendConfirmation, sendSubscribeConfirmation } from '@/lib/email'
import { monthIndex } from '@/lib/dates'
import { routes } from '@/lib/routes'
import type { GoingSummary } from '@/lib/types'
import { cancelSchema, profileSchema, subscribeSchema } from '@/lib/validators'
import { getCurrentVisitor, getVisitorId, newToken, setVisitorCookie } from '@/lib/visitor'
import type { Event as EventDoc } from '@/payload-types'

export type ActionResult<T = object> =
  ({ ok: true } & T) | { ok: false; error: string; needProfile?: boolean }

const GENERIC = 'Something went wrong. Please try again.'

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

/** Pages that show going state or counts for this event (spec §7a step 2). */
function revalidateEventPages(e: EventDoc) {
  const slugOf = (v: unknown) => (v && typeof v === 'object' && 'slug' in v ? String(v.slug) : null)
  const paths = [
    routes.event(e.slug),
    routes.calendar(),
    routes.myEvents(),
    routes.events(),
    routes.home(),
    routes.month(MONTH_SLUGS[monthIndex(e.startDate.slice(0, 10))]),
  ]
  const seg = slugOf(e.segment)
  const reg = slugOf(e.region)
  const city = slugOf(e.city)
  if (seg) paths.push(routes.segment(seg))
  if (reg) paths.push(routes.region(reg))
  if (city) paths.push(routes.city(city))
  for (const p of paths) revalidatePath(p)
}

/** Creates or updates the visitor by email and sets the `visitor_id` cookie. */
async function upsertVisitor(raw: unknown): Promise<ActionResult<{ visitorId: number }>> {
  const parsed = profileSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? GENERIC }
  const p = parsed.data
  const payload = await getPayloadClient()

  let mainSegment: number | null = null
  if (p.mainSegment) {
    const seg = await payload.find({
      collection: 'segments',
      where: { slug: { equals: p.mainSegment } },
      limit: 1,
      depth: 0,
    })
    mainSegment = seg.docs[0]?.id ?? null
  }

  const existing = (
    await payload.find({
      collection: 'visitors',
      where: { email: { equals: p.email } },
      limit: 1,
      depth: 0,
    })
  ).docs[0]
  const data: RequiredDataFromCollectionSlug<'visitors'> = {
    email: p.email,
    fullName: p.fullName,
    company: p.company,
    role: p.role,
    fieldEmployees: p.fieldEmployees,
    mainSegment,
    emailOptIn: p.emailOptIn,
    // Record when they opted in (keep the first opt-in date).
    optInAt: p.emailOptIn ? (existing?.optInAt ?? new Date().toISOString()) : null,
    unsubscribeToken: existing?.unsubscribeToken || newToken(),
    // Opting in again re-enables email after an unsubscribe (not after a bounce).
    emailStatus:
      p.emailOptIn && existing?.emailStatus === 'unsubscribed'
        ? 'ok'
        : (existing?.emailStatus ?? 'ok'),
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

  await setVisitorCookie(visitor.id)
  return { ok: true, visitorId: visitor.id }
}

/** Save the "Tell us who you are" profile (before a going pick or guide download). */
export async function saveProfile(input: {
  profile: unknown
  website?: string
}): Promise<ActionResult> {
  if (input.website) return { ok: true }
  try {
    const res = await upsertVisitor(input.profile)
    return res.ok ? { ok: true } : res
  } catch (err) {
    console.error('saveProfile failed', err)
    return { ok: false, error: GENERIC }
  }
}

type GoingResult = ActionResult<{ going: string[]; summary: GoingSummary }>

/**
 * "I'm going". Uses the visitor cookie; with no cookie, a profile must be passed
 * (otherwise `needProfile` asks the browser to open the dialog).
 */
export async function markGoing(input: {
  eventId: string
  profile?: unknown
  website?: string
}): Promise<GoingResult> {
  if (input.website) return { ok: true, going: [], summary: emptySummary() }
  try {
    const event = await publishedEvent(input.eventId)
    if (!event) return { ok: false, error: 'This event is no longer available.' }

    let visitorId = (await getCurrentVisitor())?.id ?? null
    if (input.profile) {
      const res = await upsertVisitor(input.profile)
      if (!res.ok) return res
      visitorId = res.visitorId
    }
    if (visitorId === null)
      return { ok: false, error: 'Tell us who you are first.', needProfile: true }

    const payload = await getPayloadClient()
    const existing = await payload.find({
      collection: 'rsvps',
      where: { and: [{ visitor: { equals: visitorId } }, { event: { equals: event.id } }] },
      limit: 1,
      depth: 0,
    })
    if (!existing.docs.length) {
      try {
        await payload.create({ collection: 'rsvps', data: { visitor: visitorId, event: event.id } })
        // New RSVP: confirmation email (skipped unless the visitor opted in).
        const vid = visitorId
        await runAfterResponse(() => sendConfirmation(vid, event.id))
      } catch (err) {
        // A double click can race the unique (visitor, event) index: already saved.
        if (!/unique|duplicate/i.test(String(err))) throw err
      }
    }
    revalidateEventPages(event)
    return {
      ok: true,
      going: await getRsvpEventIds(visitorId),
      summary: await getEventGoingSummary(event.id),
    }
  } catch (err) {
    console.error('markGoing failed', err)
    return { ok: false, error: GENERIC }
  }
}

/**
 * "Remove from My events" (after the confirm dialog). Deletes the RSVP, which also
 * stops attendee reminders and update emails for the event (a separate alert
 * subscription is untouched), and records the reason. Returns the cancellation id
 * so the toast's Undo can restore the RSVP.
 */
export async function removeGoing(input: {
  eventId: string
  reason: unknown
  note?: unknown
}): Promise<
  ActionResult<{ going: string[]; summary: GoingSummary; cancellationId: number | null }>
> {
  const parsed = cancelSchema.safeParse({ reason: input.reason, note: input.note })
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? GENERIC }
  try {
    const visitorId = await getVisitorId()
    const id = Number(input.eventId)
    if (visitorId === null || !Number.isInteger(id) || id <= 0)
      return { ok: true, going: [], summary: emptySummary(), cancellationId: null }
    const payload = await getPayloadClient()
    const event = await publishedEvent(id)
    const removed = await payload.delete({
      collection: 'rsvps',
      where: { and: [{ visitor: { equals: visitorId } }, { event: { equals: id } }] },
      depth: 0,
    })
    // Only record a cancellation when there was an RSVP to remove (not on a repeat click).
    const cancellation = removed.docs.length
      ? await payload.create({
          collection: 'rsvp-cancellations',
          data: {
            visitor: visitorId,
            event: id,
            eventName: event?.name ?? null,
            reason: parsed.data.reason,
            note: parsed.data.note || null,
            cancelledAt: new Date().toISOString(),
          },
          depth: 0,
        })
      : null
    if (event) revalidateEventPages(event)
    return {
      ok: true,
      going: await getRsvpEventIds(visitorId),
      summary: await getEventGoingSummary(id),
      cancellationId: cancellation?.id ?? null,
    }
  } catch (err) {
    console.error('removeGoing failed', err)
    return { ok: false, error: GENERIC }
  }
}

/**
 * Undo in the "Removed from your events" toast: restores the RSVP (no new
 * confirmation email) and deletes the cancellation record.
 */
export async function restoreGoing(input: {
  eventId: string
  cancellationId: number
}): Promise<GoingResult> {
  try {
    const visitorId = await getVisitorId()
    if (visitorId === null) return { ok: false, error: GENERIC, needProfile: true }
    const event = await publishedEvent(input.eventId)
    if (!event) return { ok: false, error: 'This event is no longer available.' }
    const payload = await getPayloadClient()
    // Only the visitor's own cancellation for this event.
    await payload.delete({
      collection: 'rsvp-cancellations',
      where: {
        and: [
          { id: { equals: Number(input.cancellationId) || 0 } },
          { visitor: { equals: visitorId } },
          { event: { equals: event.id } },
        ],
      },
      depth: 0,
    })
    try {
      await payload.create({ collection: 'rsvps', data: { visitor: visitorId, event: event.id } })
    } catch (err) {
      if (!/unique|duplicate/i.test(String(err))) throw err
    }
    revalidateEventPages(event)
    return {
      ok: true,
      going: await getRsvpEventIds(visitorId),
      summary: await getEventGoingSummary(event.id),
    }
  } catch (err) {
    console.error('restoreGoing failed', err)
    return { ok: false, error: GENERIC }
  }
}

/** "Get updates about this event" (§7c). Returns a token that turns the alert off. */
export async function subscribeToEvent(input: {
  eventId: string
  email: string
  website?: string
}): Promise<ActionResult<{ token: string }>> {
  if (input.website) return { ok: true, token: '' }
  const parsed = subscribeSchema.safeParse({ email: input.email })
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? GENERIC }
  try {
    const event = await publishedEvent(input.eventId)
    if (!event) return { ok: false, error: 'This event is no longer available.' }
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
