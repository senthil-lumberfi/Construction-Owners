import 'server-only'

/** Applies a signed unsubscribe token (spec §7d). RSVPs stay. */
import { getPayloadClient } from './cms'
import { verifyUnsubscribeToken } from './unsubscribe'

export type UnsubscribeOutcome =
  { ok: true; scope: 'all' | 'event'; eventName: string | null } | { ok: false }

export async function applyUnsubscribe(
  value: string | null | undefined,
): Promise<UnsubscribeOutcome> {
  const parsed = verifyUnsubscribeToken(value)
  if (!parsed) return { ok: false }
  const payload = await getPayloadClient()

  if (parsed.kind === 'v') {
    const v = (
      await payload.find({
        collection: 'visitors',
        where: { unsubscribeToken: { equals: parsed.token } },
        limit: 1,
        depth: 0,
      })
    ).docs[0]
    if (!v) return { ok: false }
    if (v.emailStatus !== 'bounced') {
      await payload.update({
        collection: 'visitors',
        id: v.id,
        data: { emailOptIn: false, emailStatus: 'unsubscribed' },
        depth: 0,
      })
    }
    // "All event emails" also covers alerts they set up with the same address.
    await payload.update({
      collection: 'event-subscriptions',
      where: { email: { equals: v.email } },
      data: { active: false },
      depth: 0,
    })
    return { ok: true, scope: 'all', eventName: null }
  }

  const sub = (
    await payload.find({
      collection: 'event-subscriptions',
      where: { unsubscribeToken: { equals: parsed.token } },
      limit: 1,
      depth: 1,
    })
  ).docs[0]
  if (!sub) return { ok: false }
  await payload.update({
    collection: 'event-subscriptions',
    id: sub.id,
    data: { active: false },
    depth: 0,
  })
  return {
    ok: true,
    scope: 'event',
    eventName: typeof sub.event === 'object' ? (sub.event.name ?? null) : null,
  }
}
