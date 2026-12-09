/**
 * Event update emails (spec §7d). When a published event's dates, dates-confirmed
 * flag (false → true), venue, city or status (→ cancelled) changes and
 * "Notify attendees" is on, attendees and subscribers get one email naming the
 * change. Content-only edits send nothing. The email log's change key stops repeats.
 *
 * The change is described without words (kind, dates, venue, city id); each email
 * writes it in its recipient's language (src/lib/email).
 */
import { createHash } from 'crypto'
import type { CollectionAfterChangeHook, CollectionBeforeChangeHook } from 'payload'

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

export type UpdateKind = 'cancelled' | 'confirmed' | 'dates' | 'location'
/** Both null while the dates are to be announced. */
export interface DayRange {
  startDate: string | null
  endDate: string | null
}
/** `cityId` is null while the city is to be announced. */
export interface Place {
  venue: string
  cityId: number | null
}
export type NeutralChange =
  | { key: 'status' }
  | { key: 'dates'; from: DayRange; to: DayRange }
  | { key: 'confirmed'; to: DayRange }
  | { key: 'location'; from: Place; to: Place }
export interface EventUpdateInfo {
  kind: UpdateKind
  changes: NeutralChange[]
  changeKey: string
}

/** The titles the change key was first built from; kept so keys never change. */
const KEY_TITLES: Record<UpdateKind, string> = {
  cancelled: 'Cancelled',
  confirmed: 'Dates confirmed',
  dates: 'Date change',
  location: 'Location update',
}

export function describeChanges(before: EventLike, after: EventLike): EventUpdateInfo | null {
  const datesChanged =
    day(before.startDate) !== day(after.startDate) || day(before.endDate) !== day(after.endDate)
  const confirmed = !before.datesConfirmed && Boolean(after.datesConfirmed)
  const moved =
    (before.venue ?? '').trim() !== (after.venue ?? '').trim() ||
    relId(before.city) !== relId(after.city)
  const cancelled = before.status !== 'cancelled' && after.status === 'cancelled'
  if (!datesChanged && !confirmed && !moved && !cancelled) return null

  const dates = (e: EventLike): DayRange => ({
    startDate: day(e.startDate),
    endDate: day(e.endDate),
  })
  const place = (e: EventLike): Place => ({ venue: (e.venue ?? '').trim(), cityId: relId(e.city) })
  const changes: NeutralChange[] = []
  if (cancelled) changes.push({ key: 'status' })
  if (datesChanged) changes.push({ key: 'dates', from: dates(before), to: dates(after) })
  if (confirmed) changes.push({ key: 'confirmed', to: dates(after) })
  if (moved) changes.push({ key: 'location', from: place(before), to: place(after) })

  const kind: UpdateKind = cancelled
    ? 'cancelled'
    : confirmed
      ? 'confirmed'
      : datesChanged
        ? 'dates'
        : 'location'
  const changeKey = createHash('sha1')
    .update(
      JSON.stringify([
        KEY_TITLES[kind],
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
  return { kind, changes, changeKey }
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
  const update = describeChanges(before, doc as EventLike)
  if (!update) return doc
  try {
    // Loaded lazily: the email module is server-only and the Payload CLI loads this config.
    const { runAfterResponse, sendEventUpdate } = await import('@/lib/email')
    const id = doc.id as number
    await runAfterResponse(async () => {
      // Runs after the save commits: each locale's email reads the published values.
      const tally = await sendEventUpdate(id, update)
      console.info(`[email] update "${update.kind}" for event ${id}:`, tally)
    })
  } catch (err) {
    console.error('[email] could not queue the update email', err)
  }
  return doc
}
