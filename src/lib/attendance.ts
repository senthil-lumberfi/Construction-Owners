import 'server-only'

/** RSVP counts for "Who's going" and the going labels (never names). Local API only. */
import { ROLES, type Role } from '@/data/options'

import { getPayloadClient } from './cms'
import type { GoingSummary } from './types'

const idOf = (v: unknown): string =>
  String(v && typeof v === 'object' && 'id' in v ? (v as { id: unknown }).id : v)

const emptyByRole = () => Object.fromEntries(ROLES.map((r) => [r, 0])) as Record<Role, number>

/** Total going per event id (only events with at least one RSVP). */
export async function getGoingCounts(): Promise<Record<string, number>> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'rsvps',
    pagination: false,
    depth: 0,
    select: { event: true },
  })
  const counts: Record<string, number> = {}
  for (const r of docs) {
    const id = idOf(r.event)
    counts[id] = (counts[id] ?? 0) + 1
  }
  return counts
}

/** Total plus a count per role for one event. */
export async function getEventGoingSummary(eventId: string | number): Promise<GoingSummary> {
  const byRole = emptyByRole()
  const id = Number(eventId)
  if (!Number.isInteger(id) || id <= 0) return { total: 0, byRole }
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'rsvps',
    where: { event: { equals: id } },
    pagination: false,
    depth: 1,
    select: { visitor: true },
    populate: { visitors: { role: true } },
  })
  let total = 0
  for (const r of docs) {
    const role = (typeof r.visitor === 'object' ? r.visitor?.role : null) as Role | null
    if (role && role in byRole) byRole[role]++
    total++
  }
  return { total, byRole }
}

/** Event ids the visitor is going to, as strings (domain ids), oldest first. */
export async function getRsvpEventIds(visitorId: number): Promise<string[]> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'rsvps',
    where: { visitor: { equals: visitorId } },
    pagination: false,
    depth: 0,
    sort: 'createdAt',
    select: { event: true },
  })
  return docs.map((r) => idOf(r.event))
}
