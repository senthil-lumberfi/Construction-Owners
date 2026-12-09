import 'server-only'

/** RSVP counts for "Who's going" and the going labels (never names). Local API only. */
import { ROLES, type Role } from '@/data/options'

import { getPayloadClient } from './cms'
import { maskEmail } from './device'
import { DEFAULT_LOCALE, isLocale, type Locale } from './locales'
import type { DeviceState, GoingSummary } from './types'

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

/**
 * Going state for the emails used on one device: which of them is going to which
 * event (and on which site each RSVP was made), the masked emails (My events) and
 * whose RSVP is the newest (prefill).
 */
export async function getDeviceState(
  visitors: { id: number; email: string }[],
): Promise<DeviceState & { recentVisitorId: number | null }> {
  const emails = visitors.map((v) => ({ id: String(v.id), masked: maskEmail(v.email) }))
  if (!visitors.length) return { going: [], goingBy: {}, emails, sites: {}, recentVisitorId: null }
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'rsvps',
    where: { visitor: { in: visitors.map((v) => v.id) } },
    pagination: false,
    depth: 0,
    sort: '-createdAt',
    select: { event: true, visitor: true, locale: true },
  })
  const goingBy: Record<string, string[]> = {}
  const sites: Record<string, Record<string, Locale>> = {}
  for (const r of docs) {
    const list = (goingBy[idOf(r.event)] ??= [])
    const who = idOf(r.visitor)
    if (!list.includes(who)) list.push(who)
    ;(sites[idOf(r.event)] ??= {})[who] = isLocale(r.locale) ? r.locale : DEFAULT_LOCALE
  }
  return {
    going: Object.keys(goingBy),
    goingBy,
    emails,
    sites,
    recentVisitorId: docs.length ? Number(idOf(docs[0].visitor)) : visitors[0].id,
  }
}
