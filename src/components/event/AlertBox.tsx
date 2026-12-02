'use client'

/**
 * "Get updates about this event" (live site `renderAlert`). Email only, no
 * profile needed. Phase 1 keeps the subscription in localStorage; Phase 2 adds
 * the server record (§7c).
 */
import { useState, type FormEvent } from 'react'

import { UiIcon } from '@/components/icons'
import { useToast, useVisitor } from '@/components/VisitorProvider'
import { subscribeSchema } from '@/lib/validators'

export function AlertBox({
  eventId,
  eventName,
  partner = false,
}: {
  eventId: string
  eventName: string
  /** Media partner events also send new stories, interviews and photos. */
  partner?: boolean
}) {
  const { subs, me, subscriptionFor, subscribe, unsubscribe } = useVisitor()
  const toast = useToast()
  const [error, setError] = useState('')
  const email = subscriptionFor(eventId)
  // Prefill with the last email used for alerts, else the profile email.
  const prefill = subs.at(-1)?.email ?? me?.email ?? ''

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const value = String(new FormData(e.currentTarget).get('email') ?? '')
    const parsed = subscribeSchema.safeParse({ email: value })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Enter a valid email, like name@company.com.')
      return
    }
    setError('')
    subscribe(eventId, parsed.data.email)
    toast(`Subscribed. We’ll email you about ${eventName}.`)
  }

  if (email) {
    return (
      <section className="alertbox" aria-label="Event updates by email">
        <div className="al-ic">
          <UiIcon name="bell" />
        </div>
        <div>
          <b>Alerts are on for this event</b>
          <p>
            We’ll email <strong>{email}</strong> if the dates, venue or registration details change.
          </p>
        </div>
        <button
          type="button"
          className="linkbtn"
          onClick={() => {
            unsubscribe(eventId)
            toast('Alerts turned off for this event.')
          }}
        >
          Turn off alerts
        </button>
      </section>
    )
  }

  return (
    <section className="alertbox" aria-label="Event updates by email">
      <div className="al-ic">
        <UiIcon name="bell" />
      </div>
      <div className="al-main">
        <b>Get updates about this event</b>
        <p>
          We’ll email you if the dates, venue or registration details change
          {partner ? ', plus new stories, interviews and photos from our coverage' : ''}. Email
          only, and you can turn it off anytime.
        </p>
        <form className="al-form" noValidate onSubmit={onSubmit}>
          <label className="sr" htmlFor="alEmail">
            Email address
          </label>
          <input
            // Remount when the prefill arrives from localStorage after hydration.
            key={prefill}
            id="alEmail"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            defaultValue={prefill}
            required
          />
          <button className="btn navy" type="submit">
            Subscribe
          </button>
        </form>
        <div className="err" role="alert">
          {error}
        </div>
      </div>
    </section>
  )
}
