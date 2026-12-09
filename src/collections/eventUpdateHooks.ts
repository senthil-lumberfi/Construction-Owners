/**
 * Event update emails (spec §7d). When a published event's dates, dates-confirmed
 * flag (false → true), venue, city or status (→ cancelled) changes and
 * "Notify attendees" is on, attendees and subscribers get one email naming the
 * change. Content-only edits send nothing. The email log's change key stops repeats.
 */
import { createHash } from 'crypto'
import type { CollectionAfterChangeHook, CollectionBeforeChangeHook, PayloadRequest } from 'payload'

import { DATES_TBA, range } from '@/lib/dates'

type EventLike = {
  id: number
  _status?: string | null
  name: string
  slug: string
  startDate?: string | null
  endDate?: string | null
  datesConfirmed?: boolean | null
  venue?: string | null
  city?: number | { id: number } | null
  status: 'scheduled' | 'cancelled'
}

const day = (v: string | null | undefined) => (v ? v.slice(0, 10) : null)
const relId = (v: number | { id: number } | null | undefined) =>
  v == null ? null : typeof v === 'object' ? v.id : v

/** Remember the published version before this save, and the one-save notify toggle. */
export const captureBeforePublish: CollectionBeforeChangeHook = async ({
  data,
  originalDoc,
  operation,
  req,
}) => {
  if (operation !== 'update' || req.context?.skipRevalidate) return data
  // "Notify attendees" applies to this save only: unchecking it suppresses the email,
  // and it switches back on afterwards.
  if (data.notifyAttendees === false) {
    req.context.suppressNotify = true
    data.notifyAttendees = true
  }
  if (data._status === 'published' && originalDoc?.id) {
    const before = await req.payload
      .findByID({ collection: 'events', id: originalDoc.id, draft: false, depth: 0, req })
      .catch(() => null)
    if (before?._status === 'published') req.context.publishedBefore = before
  }
  return data
}

async function placeLabel(req: PayloadRequest, e: EventLike): Promise<string> {
  const cityId = relId(e.city)
  const city = cityId
    ? await req.payload
        .findByID({ collection: 'cities', id: cityId, depth: 0, req })
        .catch(() => null)
    : null
  const name = city?.name ?? 'To be announced'
  return e.venue?.trim() ? `${e.venue.trim()}, ${name}` : name
}

export async function describeChanges(req: PayloadRequest, before: EventLike, after: EventLike) {
  const datesChanged =
    day(before.startDate) !== day(after.startDate) || day(before.endDate) !== day(after.endDate)
  const confirmed = !before.datesConfirmed && Boolean(after.datesConfirmed)
  const moved =
    (before.venue ?? '').trim() !== (after.venue ?? '').trim() ||
    relId(before.city) !== relId(after.city)
  const cancelled = before.status !== 'cancelled' && after.status === 'cancelled'
  if (!datesChanged && !confirmed && !moved && !cancelled) return null

  const dates = (e: EventLike) => {
    const startDate = day(e.startDate)
    const endDate = day(e.endDate)
    return startDate && endDate ? range({ startDate, endDate }) : DATES_TBA
  }
  const changes: { label: string; from: string; to: string }[] = []
  if (cancelled) changes.push({ label: 'Status', from: '', to: 'Cancelled' })
  if (datesChanged) changes.push({ label: 'Dates', from: dates(before), to: dates(after) })
  if (confirmed) changes.push({ label: 'Dates confirmed', from: '', to: dates(after) })
  if (moved)
    changes.push({
      label: 'Location',
      from: await placeLabel(req, before),
      to: await placeLabel(req, after),
    })

  const title = cancelled
    ? 'Cancelled'
    : confirmed
      ? 'Dates confirmed'
      : datesChanged
        ? 'Date change'
        : 'Location update'
  const changeKey = createHash('sha1')
    .update(
      JSON.stringify([
        title,
        day(after.startDate),
        day(after.endDate),
        Boolean(after.datesConfirmed),
        (after.venue ?? '').trim(),
        relId(after.city),
        after.status,
      ]),
    )
    .digest('hex')
    .slice(0, 16)
  return { title, changes, changeKey }
}

export const notifyOnChange: CollectionAfterChangeHook = async ({ doc, req }) => {
  const before = req.context?.publishedBefore as EventLike | undefined
  if (
    !before ||
    doc._status !== 'published' ||
    req.context?.suppressNotify ||
    req.context?.skipRevalidate
  ) {
    return doc
  }
  const update = await describeChanges(req, before, doc as EventLike)
  if (!update) return doc
  try {
    // Loaded lazily: the email module is server-only and the Payload CLI loads this config.
    const { runAfterResponse, sendEventUpdate } = await import('@/lib/email')
    const id = doc.id as number
    await runAfterResponse(async () => {
      const { getPayloadClient } = await import('@/lib/cms')
      const payload = await getPayloadClient()
      // Re-read after the save commits so the email shows the published values.
      const fresh = await payload.findByID({ collection: 'events', id, depth: 1, draft: false })
      const tally = await sendEventUpdate(fresh, update)
      console.info(`[email] update "${update.title}" for ${fresh.slug}:`, tally)
    })
  } catch (err) {
    console.error('[email] could not queue the update email', err)
  }
  return doc
}
