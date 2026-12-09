import 'server-only'

/**
 * Insights (spec §7g): per published event, the going total broken down by role and
 * by company size, guide downloads, active subscribers and RSVP cancellations
 * ("removed from My events") by reason. Used by the admin view
 * and the CSV export. Local API only.
 */
import type { Payload } from 'payload'

import {
  CANCEL_REASON_KEYS,
  CANCEL_REASONS,
  MONTHS,
  ROLES,
  SIZES,
  type CancelReason,
  type FieldEmployees,
  type Role,
} from '@/data/options'

export interface InsightsFilters {
  /** Segment slug */
  segment?: string
  /** 1–12 */
  month?: number
}

export interface InsightsRow {
  id: number
  name: string
  slug: string
  /** '' while the dates are to be announced. */
  startDate: string
  segment: string
  going: number
  byRole: Record<Role, number>
  bySize: Record<FieldEmployees, number>
  downloads: number
  subscribers: number
  /** RSVPs removed from My events (Undo deletes the record again). */
  removed: number
  removedBy: Record<CancelReason, number>
}

export interface InsightsData {
  rows: InsightsRow[]
  totals: Omit<InsightsRow, 'id' | 'name' | 'slug' | 'startDate' | 'segment'>
  segments: { slug: string; label: string }[]
  filters: InsightsFilters
}

const zero = <K extends string>(keys: readonly K[]) =>
  Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>
const idOf = (v: unknown) =>
  Number(v && typeof v === 'object' && 'id' in v ? (v as { id: unknown }).id : v)

export function parseInsightsFilters(
  sp: Record<string, string | string[] | undefined> | undefined,
): InsightsFilters {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
  const month = Number(one(sp?.month))
  return {
    segment: one(sp?.segment) || undefined,
    month: Number.isInteger(month) && month >= 1 && month <= 12 ? month : undefined,
  }
}

export async function getInsights(
  payload: Payload,
  filters: InsightsFilters,
): Promise<InsightsData> {
  const all = { pagination: false, depth: 0 } as const
  const [segments, events, rsvps, downloads, subs, cancellations] = await Promise.all([
    payload.find({
      collection: 'segments',
      ...all,
      sort: 'sortOrder',
      select: { slug: true, label: true },
    }),
    payload.find({
      collection: 'events',
      ...all,
      draft: false,
      sort: 'startDate',
      where: { _status: { equals: 'published' } },
      select: { name: true, slug: true, startDate: true, segments: true },
    }),
    payload.find({
      collection: 'rsvps',
      pagination: false,
      depth: 1,
      select: { event: true, visitor: true },
      populate: { visitors: { role: true, fieldEmployees: true } },
    }),
    payload.find({ collection: 'guide-downloads', ...all, select: { event: true } }),
    payload.find({
      collection: 'event-subscriptions',
      ...all,
      where: { active: { equals: true } },
      select: { event: true },
    }),
    payload.find({
      collection: 'rsvp-cancellations',
      ...all,
      select: { event: true, reason: true },
    }),
  ])

  const segById = new Map(segments.docs.map((s) => [s.id, s]))
  const rows = new Map<number, InsightsRow>()
  for (const e of events.docs) {
    // The main segment (the first) labels the row; the filter matches any of them.
    const segs = (e.segments ?? []).flatMap((s) => segById.get(idOf(s)) ?? [])
    const seg = segs[0]
    const start = e.startDate?.slice(0, 10) ?? ''
    if (filters.segment && !segs.some((s) => s.slug === filters.segment)) continue
    if (filters.month && (!start || Number(start.slice(5, 7)) !== filters.month)) continue
    rows.set(e.id, {
      id: e.id,
      name: e.name ?? '',
      slug: e.slug ?? '',
      startDate: start,
      segment: seg?.label ?? '',
      going: 0,
      byRole: zero(ROLES),
      bySize: zero(SIZES),
      downloads: 0,
      subscribers: 0,
      removed: 0,
      removedBy: zero(CANCEL_REASON_KEYS),
    })
  }
  for (const r of rsvps.docs) {
    const row = rows.get(idOf(r.event))
    if (!row) continue
    row.going++
    const v = typeof r.visitor === 'object' ? r.visitor : null
    if (v?.role && v.role in row.byRole) row.byRole[v.role as Role]++
    if (v?.fieldEmployees && v.fieldEmployees in row.bySize)
      row.bySize[v.fieldEmployees as FieldEmployees]++
  }
  for (const d of downloads.docs) {
    const row = rows.get(idOf(d.event))
    if (row) row.downloads++
  }
  for (const s of subs.docs) {
    const row = rows.get(idOf(s.event))
    if (row) row.subscribers++
  }
  for (const c of cancellations.docs) {
    const row = rows.get(idOf(c.event))
    if (!row) continue
    row.removed++
    if (c.reason in row.removedBy) row.removedBy[c.reason]++
  }

  const list = [...rows.values()]
  const totals = {
    going: 0,
    byRole: zero(ROLES),
    bySize: zero(SIZES),
    downloads: 0,
    subscribers: 0,
    removed: 0,
    removedBy: zero(CANCEL_REASON_KEYS),
  }
  for (const r of list) {
    totals.going += r.going
    totals.downloads += r.downloads
    totals.subscribers += r.subscribers
    totals.removed += r.removed
    for (const k of CANCEL_REASON_KEYS) totals.removedBy[k] += r.removedBy[k]
    for (const k of ROLES) totals.byRole[k] += r.byRole[k]
    for (const k of SIZES) totals.bySize[k] += r.bySize[k]
  }
  return {
    rows: list,
    totals,
    segments: segments.docs.map((s) => ({ slug: s.slug ?? '', label: s.label ?? '' })),
    filters,
  }
}

const csvCell = (v: string | number) => {
  const s = String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function insightsCsv(data: InsightsData): string {
  const head = [
    'Event',
    'Start date',
    'Segment',
    'Going',
    ...ROLES.map((r) => `Role: ${r}`),
    ...SIZES.map((s) => `Field employees: ${s}`),
    'Guide downloads',
    'Subscribers',
    'Removed from My events',
    ...CANCEL_REASON_KEYS.map((k) => `Removed: ${CANCEL_REASONS[k]}`),
    'URL path',
  ]
  const lines = data.rows.map((r) => [
    r.name,
    r.startDate,
    r.segment,
    r.going,
    ...ROLES.map((k) => r.byRole[k]),
    ...SIZES.map((k) => r.bySize[k]),
    r.downloads,
    r.subscribers,
    r.removed,
    ...CANCEL_REASON_KEYS.map((k) => r.removedBy[k]),
    `/events/${r.slug}`,
  ])
  return [head, ...lines].map((l) => l.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

export const MONTH_OPTIONS = MONTHS.map((name, i) => ({ value: i + 1, name }))
