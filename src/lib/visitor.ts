import 'server-only'

/**
 * Visitor cookie helpers (spec §7a). `visitor_id` is httpOnly and signed (HMAC with
 * PAYLOAD_SECRET) and holds the visitor ids used on this device, most recent first
 * (one visitor per email; see ./device.ts). A guessed id can't be used to read
 * someone's list.
 */
import { randomBytes } from 'crypto'
import { cookies } from 'next/headers'

import type { Visitor } from '@/payload-types'

import { getPayloadClient } from './cms'
import { decodeDeviceCookie, encodeDeviceCookie, rememberId } from './device'

export const VISITOR_COOKIE = 'visitor_id'
const ONE_YEAR = 60 * 60 * 24 * 365
const secret = () => process.env.PAYLOAD_SECRET || 'dev-secret'

/** Visitor ids used on this device, most recent first. */
export async function getVisitorIds(): Promise<number[]> {
  return decodeDeviceCookie((await cookies()).get(VISITOR_COOKIE)?.value, secret())
}

/** The device's visitor records, most recent first (deleted visitors are skipped). */
export async function getDeviceVisitors(ids?: number[]): Promise<Visitor[]> {
  const list = ids ?? (await getVisitorIds())
  if (!list.length) return []
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'visitors',
    where: { id: { in: list } },
    pagination: false,
    depth: 0,
  })
  const byId = new Map(docs.map((v) => [v.id, v]))
  return list.flatMap((id) => byId.get(id) ?? [])
}

/** The most recently used visitor on this device, or null. */
export async function getCurrentVisitor(): Promise<Visitor | null> {
  return (await getDeviceVisitors())[0] ?? null
}

export async function setVisitorIds(ids: number[]) {
  const jar = await cookies()
  if (!ids.length) {
    jar.delete(VISITOR_COOKIE)
    return
  }
  jar.set(VISITOR_COOKIE, encodeDeviceCookie(ids, secret()), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: ONE_YEAR,
    path: '/',
  })
}

/** Add a visitor to this device's list (first = most recent). Returns the new list. */
export async function rememberVisitor(id: number): Promise<number[]> {
  const ids = rememberId(await getVisitorIds(), id)
  await setVisitorIds(ids)
  return ids
}

export const newToken = () => randomBytes(24).toString('base64url')
