'use client'

/**
 * A HubSpot form on its own page (/submit-event, /media-partner), with HubSpot's
 * current embed: the portal's script (next/script, afterInteractive; Next loads it
 * once however many form pages are opened) turns a `div.hs-form-frame` into the form.
 *
 * The div is added from an effect as a direct child of this box: the script watches
 * for new `.hs-form-frame` divs only a few levels into what's added to the page, so a
 * div deep inside a page opened by client-side navigation could be missed.
 *
 * If the script is blocked (an ad or content blocker) or the form doesn't appear in
 * time, a message says so, with the contact email from Site settings when set.
 */
import Script from 'next/script'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'

import { hubSpotEmbedScriptUrl } from '@/lib/hubspot'
import type { HubSpotFormRef } from '@/lib/form-pages'

/** How long the form may take to appear before the message shows. */
const LOAD_TIMEOUT_MS = 15000

type Status = 'loading' | 'ready' | 'error'

export function HubSpotEmbedForm({
  form,
  contactEmail,
}: {
  /** null: no valid IDs in Site settings (the message shows). */
  form: HubSpotFormRef | null
  contactEmail: string | null
}) {
  const t = useTranslations('formPage')
  const box = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<Status>('loading')
  const portalId = form?.portalId
  const formId = form?.formId
  const region = form?.region

  useEffect(() => {
    const host = box.current
    if (!host || !portalId || !formId || !region) return
    const frame = document.createElement('div')
    frame.className = 'hs-form-frame'
    frame.dataset.region = region
    frame.dataset.formId = formId
    frame.dataset.portalId = portalId
    host.appendChild(frame)
    // The form is in once HubSpot has put something in the div.
    let timer = 0
    const seen = new MutationObserver(() => {
      if (frame.childElementCount > 0) {
        window.clearTimeout(timer)
        seen.disconnect()
        setStatus('ready')
      }
    })
    seen.observe(frame, { childList: true })
    // Still watched after this: a form that turns up late replaces the message.
    timer = window.setTimeout(() => setStatus('error'), LOAD_TIMEOUT_MS)
    return () => {
      window.clearTimeout(timer)
      seen.disconnect()
      frame.remove()
    }
  }, [portalId, formId, region])

  const failed = !form || status === 'error'
  return (
    <div className="form-embed">
      {form ? (
        <Script
          id={`hs-forms-embed-${form.portalId}`}
          src={hubSpotEmbedScriptUrl(form.portalId, form.region)}
          strategy="afterInteractive"
          onError={() => setStatus('error')}
        />
      ) : null}
      <p
        className={failed ? 'form-embed-msg err' : status === 'ready' ? 'sr' : 'form-embed-msg'}
        role="status"
      >
        {failed
          ? contactEmail
            ? t.rich('failedEmail', {
                email: contactEmail,
                link: (chunks) => <a href={`mailto:${contactEmail}`}>{chunks}</a>,
              })
            : t('failed')
          : status === 'loading'
            ? t('loading')
            : null}
      </p>
      <div ref={box} hidden={failed} />
    </div>
  )
}
