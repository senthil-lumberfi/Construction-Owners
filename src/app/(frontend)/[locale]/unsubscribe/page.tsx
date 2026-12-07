import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { Chip } from '@/components/Chip'
import { routes } from '@/lib/routes'
import { applyUnsubscribe } from '@/lib/unsubscribe-actions'
import { verifyUnsubscribeToken } from '@/lib/unsubscribe'

export const metadata: Metadata = {
  title: 'Unsubscribe',
  robots: { index: false, follow: false },
}

/**
 * Unsubscribe page (spec §7d). The link only shows a button, so mail scanners that
 * open links can't unsubscribe anyone; the button (or the one-click header) does it.
 */
export default async function UnsubscribePage({ searchParams }: PageProps<'/unsubscribe'>) {
  const sp = await searchParams
  const token = typeof sp.token === 'string' ? sp.token : ''
  const done = sp.done === 'all' || sp.done === 'event' ? sp.done : null
  const valid = Boolean(verifyUnsubscribeToken(token))

  async function confirm(formData: FormData) {
    'use server'
    const t = String(formData.get('token') ?? '')
    const res = await applyUnsubscribe(t)
    redirect(
      res.ok ? `/unsubscribe?done=${res.scope}` : `/unsubscribe?token=${encodeURIComponent(t)}`,
    )
  }

  return (
    <div className="wrap">
      <div className="page-h">
        {done ? (
          <>
            <h1 className="display">You’re unsubscribed</h1>
            <p>
              {done === 'all'
                ? 'We won’t send you any more event emails. Your saved events stay in My events.'
                : 'We won’t email you about this event anymore.'}
            </p>
          </>
        ) : valid ? (
          <>
            <h1 className="display">Unsubscribe from event emails</h1>
            <p>
              {token.startsWith('v.')
                ? 'Stop all emails about the events you saved and the alerts you set up. Your saved events stay in My events.'
                : 'Stop emails about this event.'}
            </p>
            <form action={confirm} style={{ marginTop: 20 }}>
              <input type="hidden" name="token" value={token} />
              <button type="submit" className="btn pri">
                Unsubscribe
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 className="display">This link doesn’t work</h1>
            <p>
              The unsubscribe link is incomplete or has expired. Use the link in your most recent
              email, or reply to it and we’ll take you off the list.
            </p>
          </>
        )}
      </div>
      <div className="ev-tags" style={{ marginTop: 8 }}>
        <Chip href={routes.home()}>Explore events</Chip>
        <Chip href={routes.myEvents()}>My events</Chip>
      </div>
    </div>
  )
}
