import 'server-only'

/**
 * Unsubscribe links (spec §7d). The link carries the visitor's or subscription's
 * stored token plus an HMAC signed with UNSUBSCRIBE_SECRET, so it can't be forged.
 *   v.<token>.<sig>  visitor: stop all event emails (RSVPs stay)
 *   s.<token>.<sig>  one event subscription
 */
import { createHmac, timingSafeEqual } from 'crypto'

import { siteUrl } from './site-url'

export type UnsubscribeKind = 'v' | 's'

function secret(): string {
  const s = process.env.UNSUBSCRIBE_SECRET || process.env.PAYLOAD_SECRET
  if (!s) throw new Error('UNSUBSCRIBE_SECRET is not set')
  return s
}

const sign = (kind: UnsubscribeKind, token: string) =>
  createHmac('sha256', secret()).update(`unsubscribe:${kind}:${token}`).digest('base64url')

export function unsubscribeToken(kind: UnsubscribeKind, token: string): string {
  return `${kind}.${token}.${sign(kind, token)}`
}

export function unsubscribeUrl(kind: UnsubscribeKind, token: string): string {
  return `${siteUrl()}/unsubscribe?token=${encodeURIComponent(unsubscribeToken(kind, token))}`
}

/** One-click endpoint for the List-Unsubscribe-Post header (RFC 8058). */
export function oneClickUrl(kind: UnsubscribeKind, token: string): string {
  return `${siteUrl()}/api/unsubscribe?token=${encodeURIComponent(unsubscribeToken(kind, token))}`
}

export function verifyUnsubscribeToken(
  value: string | null | undefined,
): { kind: UnsubscribeKind; token: string } | null {
  if (!value) return null
  const [kind, token, mac] = value.split('.')
  if ((kind !== 'v' && kind !== 's') || !token || !mac) return null
  const expected = Buffer.from(sign(kind, token))
  const given = Buffer.from(mac)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null
  return { kind, token }
}
