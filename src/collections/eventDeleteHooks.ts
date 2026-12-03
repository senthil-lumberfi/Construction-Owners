/**
 * Deleting an event. RSVPs, alert subscriptions, guide downloads and guide pins all
 * require an event, so a plain delete fails in the database. Instead:
 * - An event with RSVPs or active email alerts can't be deleted unless an admin has
 *   ticked "Also delete RSVPs and subscriptions" (and saved). The message suggests
 *   unpublishing instead.
 * - Otherwise the dependent rows are removed first, the event is unpinned from
 *   guides, and the email log and RSVP cancellations keep their history (the event
 *   link becomes empty; cancellations keep the event name as text).
 */
import type { CollectionBeforeDeleteHook } from 'payload'

import { blockDelete, isAdmin, usageList } from './shared'

export const prepareEventDelete: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const { payload } = req
  const event = await payload.findByID({ collection: 'events', id, depth: 0, draft: true, req })
  const byEvent = { event: { equals: id } }
  const [rsvps, alerts] = await Promise.all([
    payload.count({ collection: 'rsvps', where: byEvent, req }),
    payload.count({
      collection: 'event-subscriptions',
      where: { and: [byEvent, { active: { equals: true } }] },
      req,
    }),
  ])
  const people = usageList([
    [rsvps.totalDocs, 'RSVP'],
    [alerts.totalDocs, 'active email alert'],
  ])
  const confirmed = Boolean(event.deleteAttendeeData) && isAdmin(req.user as { role?: string })
  if (people && !confirmed) {
    blockDelete(
      `“${event.name}” has ${people}, so it can’t be deleted. Unpublish it instead (or set its status to Cancelled to email attendees). ` +
        'To delete it anyway, an admin can tick “Also delete RSVPs and subscriptions” in the sidebar, save, and delete again.',
    )
  }

  // Keep cancellation history readable once the event link is cleared.
  await payload.update({
    collection: 'rsvp-cancellations',
    where: byEvent,
    data: { eventName: event.name },
    depth: 0,
    req,
  })
  for (const collection of ['rsvps', 'event-subscriptions', 'guide-downloads'] as const) {
    await payload.delete({ collection, where: byEvent, depth: 0, req })
  }
  const guides = await payload.find({
    collection: 'guides',
    where: { 'pinned.event': { equals: id } },
    pagination: false,
    depth: 0,
    req,
  })
  for (const g of guides.docs) {
    await payload.update({
      collection: 'guides',
      id: g.id,
      data: { pinned: (g.pinned ?? []).filter((p) => Number(p.event) !== Number(id)) },
      depth: 0,
      req,
      context: { skipRevalidate: true },
    })
  }
}
