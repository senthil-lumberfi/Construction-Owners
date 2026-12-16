'use client'

/**
 * "Get updates about this event" (design `.notify`). Email only, no profile needed.
 * Saved as an event subscription on the server (§7c); the browser remembers it to
 * show the subscribed state, with a link to turn alerts off again. On the Canada
 * site a consent box (CASL, unticked by default) must be ticked first.
 */
import { useTranslations } from 'next-intl'
import { useState, type FormEvent } from 'react'

import { UiIcon } from '@/components/icons'
import { PrivacyNote } from '@/components/PrivacyNote'
import { useToast, useVisitor } from '@/components/VisitorProvider'
import { needsExpressConsent } from '@/lib/consent'
import { useCurrentLocale } from '@/lib/use-routes'
import { useErrorText } from '@/lib/use-error-text'
import { subscribeSchema } from '@/lib/validators'

export function AlertBox({
  eventId,
  partner = false,
}: {
  eventId: string
  /** Media partner events also send new stories, interviews and photos. */
  partner?: boolean
}) {
  const t = useTranslations('alerts')
  const { subs, me, subscriptionFor, subscribe, unsubscribe } = useVisitor()
  const toast = useToast()
  const errorText = useErrorText()
  const askConsent = needsExpressConsent(useCurrentLocale())
  const [consent, setConsent] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const email = subscriptionFor(eventId)
  // Prefill with the last email used for alerts, else the profile email.
  const prefill = subs.at(-1)?.email ?? me?.email ?? ''

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const parsed = subscribeSchema.safeParse({ email: String(form.get('email') ?? ''), consent })
    if (!parsed.success) {
      const code = parsed.error.issues[0]?.message
      setError(code ? errorText(code) : t('invalidEmail'))
      return
    }
    if (askConsent && !consent) {
      setError(errorText('consent'))
      return
    }
    setError('')
    setBusy(true)
    const failed = await subscribe(
      eventId,
      parsed.data.email,
      String(form.get('website') ?? ''),
      askConsent ? consent : undefined,
    )
    setBusy(false)
    if (failed) {
      setError(failed)
      return
    }
    toast(t('subscribedToast'))
  }

  return (
    <div className="notify">
      <span className="bell">
        {/* No size, as in the design: the icon fills the 40px square. */}
        <UiIcon name="bell" />
      </span>
      <div style={{ flex: 1 }}>
        <b>{t('title')}</b>
        <p>{partner ? t('bodyPartner') : t('body')}</p>
        {email ? (
          <>
            <p style={{ margin: 0, color: 'var(--ink)', fontWeight: 700 }}>{t('subscribed')}</p>
            <button
              type="button"
              className="off"
              onClick={() => {
                void unsubscribe(eventId)
                toast(t('offToast'))
              }}
            >
              {t('turnOff')}
            </button>
          </>
        ) : (
          <>
            <form noValidate onSubmit={onSubmit}>
              {/* Honeypot: hidden from people and assistive tech; bots tend to fill it. */}
              <div className="hp" aria-hidden="true">
                <label htmlFor="alWebsite">{t('honeypot')}</label>
                <input id="alWebsite" name="website" type="text" tabIndex={-1} autoComplete="off" />
              </div>
              <label className="sr" htmlFor="subE">
                {t('emailLabel')}
              </label>
              <input
                // Remount when the prefill arrives from localStorage after hydration.
                key={prefill}
                id="subE"
                name="email"
                type="email"
                autoComplete="email"
                placeholder={t('emailPlaceholder')}
                defaultValue={prefill}
                required
              />
              <button className="btn pri sm" type="submit" disabled={busy}>
                {t('subscribe')}
              </button>
            </form>
            {askConsent ? (
              <label className="consent">
                <input
                  type="checkbox"
                  name="consent"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                />
                <span>{t('consent')}</span>
              </label>
            ) : null}
            <div className="err" role="alert">
              {error}
            </div>
            <PrivacyNote />
          </>
        )}
      </div>
    </div>
  )
}
