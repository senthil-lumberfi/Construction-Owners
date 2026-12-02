import 'server-only'

/** RSVP counts for "Who's going" and the going labels (never names). */
import { sql } from '@payloadcms/db-postgres'

import { ROLES, type Role } from '@/data/options'

import { getPayloadClient } from './cms'
import type { GoingSummary } from './types'

type Row = Record<string, unknown>

async function query(statement: ReturnType<typeof sql>): Promise<Row[]> {
  const payload = await getPayloadClient()
  // The Postgres adapter exposes Drizzle; grouped counts are one cheap query.
  const db = payload.db as unknown as {
    drizzle: { execute: (q: unknown) => Promise<{ rows: Row[] }> }
  }
  return (await db.drizzle.execute(statement)).rows
}

/** Total going per event id (only events with at least one RSVP). */
export async function getGoingCounts(): Promise<Record<string, number>> {
  const rows = await query(sql`select event_id, count(*)::int as n from rsvps group by event_id`)
  return Object.fromEntries(rows.map((r) => [String(r.event_id), Number(r.n)]))
}

/** Total plus a count per role for one event. */
export async function getEventGoingSummary(eventId: string | number): Promise<GoingSummary> {
  const byRole = Object.fromEntries(ROLES.map((r) => [r, 0])) as Record<Role, number>
  const id = Number(eventId)
  if (!Number.isInteger(id)) return { total: 0, byRole }
  const rows = await query(sql`
    select v.role as role, count(*)::int as n
    from rsvps r join visitors v on v.id = r.visitor_id
    where r.event_id = ${id}
    group by v.role`)
  let total = 0
  for (const r of rows) {
    const role = r.role as Role
    if (role in byRole) byRole[role] = Number(r.n)
    total += Number(r.n)
  }
  return { total, byRole }
}

/** Event ids the visitor is going to, as strings (domain ids). */
export async function getRsvpEventIds(visitorId: number): Promise<string[]> {
  const rows = await query(
    sql`select event_id from rsvps where visitor_id = ${visitorId} order by created_at`,
  )
  return rows.map((r) => String(r.event_id))
}
