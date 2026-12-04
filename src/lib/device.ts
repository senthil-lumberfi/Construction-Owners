/**
 * The emails (visitor records) used on one device, kept in the signed `visitor_id`
 * cookie as a most-recent-first list of visitor ids: `12-7-3.<hmac>`.
 *
 * The old cookie held one id (`12.<hmac>`) signed the same way, so it reads as a
 * one-item list: existing visitors carry on without being asked again.
 * Pure (node:crypto only) so it can be unit-tested.
 */
import { createHmac, timingSafeEqual } from 'node:crypto'

/** Most emails remembered per device. */
export const MAX_DEVICE_EMAILS = 5

const LIST = /^\d+(?:-\d+)*$/

function sign(list: string, secret: string): string {
  return createHmac('sha256', secret).update(`visitor:${list}`).digest('base64url')
}

export function encodeDeviceCookie(ids: readonly number[], secret: string): string {
  const list = ids.join('-')
  return `${list}.${sign(list, secret)}`
}

/** Visitor ids from the cookie (most recent first), or [] when missing or tampered with. */
export function decodeDeviceCookie(value: string | null | undefined, secret: string): number[] {
  if (!value) return []
  const dot = value.lastIndexOf('.')
  if (dot <= 0) return []
  const list = value.slice(0, dot)
  const mac = value.slice(dot + 1)
  if (!LIST.test(list) || !mac) return []
  const expected = Buffer.from(sign(list, secret))
  const given = Buffer.from(mac)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return []
  return [...new Set(list.split('-').map(Number))].slice(0, MAX_DEVICE_EMAILS)
}

/** Put `id` first (most recent), drop duplicates, keep at most five. */
export function rememberId(ids: readonly number[], id: number): number[] {
  return [id, ...ids.filter((x) => x !== id)].slice(0, MAX_DEVICE_EMAILS)
}

/** "nimesh@gmail.com" → "n***@gmail.com" (My events; never the full list in public). */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf('@')
  if (at <= 0) return '***'
  return `${email[0]}***${email.slice(at)}`
}
