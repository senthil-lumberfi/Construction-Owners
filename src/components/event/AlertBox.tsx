'use client'

/**
 * "Get updates about this event" (design `.notify`). Email only, no profile needed.
 * Saved as an event subscription on the server (§7c); the browser remembers it to
 * show the subscribed state, with a link to turn alerts off again.
 */
import { useState, type FormEvent } from 'react'

import { UiIcon } from '@/components/icons'
import { useToast, useVisitor } from '@/components/VisitorProvider'
import { subscribeSchema } from '@/lib/validators'

export function AlertBox({
  eventId,
  partner = false,
}: {
  eventId: string
  /** Media partner events also send new stories, interviews and photos. */
  partner?: boolean
}) {
  const { subs, me, subscriptionFor, subscribe, unsubscribe } = useVisitor()
  const toast = useToast()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const email = subscriptionFor(eventId)
  // Prefill with the last email used for alerts, else the profile email.
  const prefill = subs.at(-1)?.email ?? me?.email ?? ''

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const parsed = subscribeSchema.safeParse({ email: String(form.get('email') ?? '') })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Enter a valid email, like name@company.com.')
      return
    }
    setError('')
    setBusy(true)
    const failed = await subscribe(eventId, parsed.data.email, String(form.get('website') ?? ''))
    setBusy(false)
    if (failed) {
      setError(failed)
      return
    }
    toast('You’re subscribed. We’ll email you about changes.')
  }

  return (
    <div className="notify">
      <span className="bell">
        {/* No size, as in the design: the icon fills the 40px square. */}
        <UiIcon name="bell" />
      </span>
      <div style={{ flex: 1 }}>
        <b>Get updates about this event</b>
        <p>
          We’ll email you if the dates, venue or registration details change
          {partner ? ', plus new stories, interviews and photos from our coverage' : ''}. Email
          only, and you can turn it off anytime.
        </p>
        {email ? (
          <>
            <p style={{ margin: 0, color: 'var(--ink)', fontWeight: 700 }}>
              ✓ You’re subscribed to updates for this event.
            </p>
            <button
              type="button"
              className="off"
              onClick={() => {
                void unsubscribe(eventId)
                toast('Alerts turned off for this event.')
              }}
            >
              Turn off alerts
            </button>
          </>
        ) : (
          <>
            <form noValidate onSubmit={onSubmit}>
              {/* Honeypot: hidden from people and assistive tech; bots tend to fill it. */}
              <div className="hp" aria-hidden="true">
                <label htmlFor="alWebsite">Website</label>
                <input id="alWebsite" name="website" type="text" tabIndex={-1} autoComplete="off" />
              </div>
              <label className="sr" htmlFor="subE">
                Email address
              </label>
              <input
                // Remount when the prefill arrives from localStorage after hydration.
                key={prefill}
                id="subE"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                defaultValue={prefill}
                required
              />
              <button className="btn pri sm" type="submit" disabled={busy}>
                Subscribe
              </button>
            </form>
            <div className="err" role="alert">
              {error}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
