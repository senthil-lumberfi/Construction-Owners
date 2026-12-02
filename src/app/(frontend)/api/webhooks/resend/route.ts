/**
 * Resend webhook (spec §7d): bounces and spam complaints. Verifies the Svix
 * signature with RESEND_WEBHOOK_SECRET, then marks the log row, stops email to the
 * visitor and turns off that address's event alerts.
 */
import { createHmac, timingSafeEqual } from 'crypto'

import { getPayloadClient } from '@/lib/cms'

export const dynamic = 'force-dynamic'

const TOLERANCE_SECONDS = 5 * 60

function verify(body: string, headers: Headers): boolean {
  const secret = process.env.RESEND_WEBHOOK_SECRET
  const id = headers.get('svix-id')
  const timestamp = headers.get('svix-timestamp')
  const signatures = headers.get('svix-signature')
  if (!secret || !id || !timestamp || !signatures) return false
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > TOLERANCE_SECONDS) return false
  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64')
  const expected = createHmac('sha256', key).update(`${id}.${timestamp}.${body}`).digest()
  return signatures.split(' ').some((part) => {
    const [version, sig] = part.split(',')
    if (version !== 'v1' || !sig) return false
    const given = Buffer.from(sig, 'base64')
    return given.length === expected.length && timingSafeEqual(given, expected)
  })
}

type ResendEvent = { type?: string; data?: { email_id?: string; to?: string[] } }

export async function POST(req: Request) {
  const body = await req.text()
  if (!verify(body, req.headers))
    return Response.json({ error: 'Invalid signature' }, { status: 401 })

  const event = JSON.parse(body) as ResendEvent
  const status =
    event.type === 'email.bounced'
      ? 'bounced'
      : event.type === 'email.complained'
        ? 'complained'
        : null
  if (!status) return Response.json({ ok: true, ignored: event.type })

  const payload = await getPayloadClient()
  const emails = new Set((event.data?.to ?? []).map((e) => e.toLowerCase()))
  if (event.data?.email_id) {
    const logs = await payload.update({
      collection: 'email-log',
      where: { resendId: { equals: event.data.email_id } },
      data: { status },
      depth: 0,
    })
    for (const l of logs.docs) emails.add(l.email)
  }
  for (const email of emails) {
    await payload.update({
      collection: 'visitors',
      where: { email: { equals: email } },
      data:
        status === 'bounced'
          ? { emailStatus: 'bounced' }
          : { emailStatus: 'unsubscribed', emailOptIn: false },
      depth: 0,
    })
    await payload.update({
      collection: 'event-subscriptions',
      where: { email: { equals: email } },
      data: { active: false },
      depth: 0,
    })
  }
  return Response.json({ ok: true })
}
