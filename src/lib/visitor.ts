import 'server-only'

/**
 * Visitor cookie helpers (spec §7a). The `visitor_id` cookie is httpOnly and signed
 * (HMAC with PAYLOAD_SECRET), so a guessed id can't be used to read someone's list.
 */
import { createHmac, randomBytes, timingSafeEqual } from 'crypto'
import { cookies } from 'next/headers'

import type { Visitor } from '@/payload-types'

import { getPayloadClient } from './cms'

export const VISITOR_COOKIE = 'visitor_id'
const ONE_YEAR = 60 * 60 * 24 * 365

function sign(id: string): string {
  return createHmac('sha256', process.env.PAYLOAD_SECRET || 'dev-secret')
    .update(`visitor:${id}`)
    .digest('base64url')
}

export function encodeVisitorCookie(id: number | string): string {
  return `${id}.${sign(String(id))}`
}

/** Visitor id from a cookie value, or null when missing or tampered with. */
export function decodeVisitorCookie(value: string | undefined | null): number | null {
  if (!value) return null
  const [id, mac] = value.split('.')
  if (!id || !mac || !/^\d+$/.test(id)) return null
  const expected = Buffer.from(sign(id))
  const given = Buffer.from(mac)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null
  return Number(id)
}

export async function getVisitorId(): Promise<number | null> {
  return decodeVisitorCookie((await cookies()).get(VISITOR_COOKIE)?.value)
}

/** The visitor record for the cookie, or null (missing, tampered or deleted visitor). */
export async function getCurrentVisitor(): Promise<Visitor | null> {
  const id = await getVisitorId()
  if (id === null) return null
  const payload = await getPayloadClient()
  try {
    return await payload.findByID({ collection: 'visitors', id, depth: 0 })
  } catch {
    return null
  }
}

export async function setVisitorCookie(id: number | string) {
  ;(await cookies()).set(VISITOR_COOKIE, encodeVisitorCookie(id), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: ONE_YEAR,
    path: '/',
  })
}

export const newToken = () => randomBytes(24).toString('base64url')
