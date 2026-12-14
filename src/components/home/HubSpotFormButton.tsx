'use client'

/**
 * A button that opens a HubSpot form in a popup ("Run an event" block). HubSpot's
 * embed script is third-party: it's loaded only when the button is clicked, never
 * with the page, and only once per page (src/lib/hubspot.ts `hubSpotScriptUrl`).
 *
 * The form is HubSpot's current embed: a `div.hs-form-frame` that the script turns into
 * the form. The div is added from an effect as a direct child of the popup's form box:
 * the script watches for new `.hs-form-frame` divs only a few levels into what's added
 * to the page, and the popup is rebuilt each time it opens.
 *
 * "Loading the form…" goes as soon as the form is ready: HubSpot's
 * `hs-form-event:on-ready` event for this form, or the form appearing in the box,
 * whichever comes first. After 8 seconds it goes anyway; if nothing has appeared by
 * then, the popup says the form couldn't load (and still shows it if it turns up).
 *
 * The popup is the site's Radix dialog (focus trap, Escape, close button, scroll lock,
 * focus back on the button); a tall form scrolls inside it.
 */
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'

import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { HUBSPOT_READY_EVENT, hubSpotScriptUrl, type HubSpotRegion } from '@/lib/hubspot'

/** How long "Loading the form…" may show. */
const LOAD_TIMEOUT_MS = 8000

const scripts = new Map<string, Promise<void>>()

/** Adds the script once; a failed load can be tried again on the next click. */
function loadScript(src: string): Promise<void> {
  let p = scripts.get(src)
  if (!p) {
    p = new Promise<void>((resolve, reject) => {
      const el = document.createElement('script')
      el.src = src
      el.async = true
      el.onload = () => resolve()
      el.onerror = () => {
        el.remove()
        reject(new Error('script failed'))
      }
      document.head.appendChild(el)
    }).catch((e) => {
      scripts.delete(src)
      throw e
    })
    scripts.set(src, p)
  }
  return p
}

type Status = 'loading' | 'ready' | 'error'

/** The form is in once HubSpot has put its iframe (or the form itself) in the div. */
const hasForm = (frame: HTMLElement) => frame.querySelector('iframe, form') !== null

export function HubSpotFormButton({
  label,
  title,
  portalId,
  formId,
  region,
  className,
}: {
  label: string
  /** The popup's heading (the card title). */
  title: string
  portalId: string
  formId: string
  region: HubSpotRegion
  className?: string
}) {
  const t = useTranslations('runEvent')
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const [status, setStatus] = useState<Status>('loading')
  // The form's box, once the popup has rendered it.
  const [box, setBox] = useState<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open || !box) return
    const frame = document.createElement('div')
    frame.className = 'hs-form-frame'
    frame.dataset.region = region
    frame.dataset.formId = formId
    frame.dataset.portalId = portalId
    box.appendChild(frame)

    let live = true
    let timer = 0
    const ready = () => {
      if (!live) return
      window.clearTimeout(timer)
      setStatus('ready')
    }
    // 1. HubSpot's own "form ready" event (it bubbles up to window).
    const onReady = (e: Event) => {
      const detail = (e as CustomEvent<{ formId?: string }>).detail
      if (!detail?.formId || detail.formId === formId) ready()
    }
    window.addEventListener(HUBSPOT_READY_EVENT, onReady)
    // 2. The form appearing in the box.
    const seen = new MutationObserver(() => {
      if (hasForm(frame)) ready()
    })
    seen.observe(frame, { childList: true, subtree: true })
    // 3. After 8 seconds: hide "Loading…"; the error only if nothing has appeared.
    timer = window.setTimeout(() => {
      if (live) setStatus(hasForm(frame) ? 'ready' : 'error')
    }, LOAD_TIMEOUT_MS)

    loadScript(hubSpotScriptUrl(portalId, region)).catch(() => {
      if (live && !hasForm(frame)) {
        window.clearTimeout(timer)
        setStatus('error')
      }
    })
    return () => {
      live = false
      window.clearTimeout(timer)
      window.removeEventListener(HUBSPOT_READY_EVENT, onReady)
      seen.disconnect()
      frame.remove()
    }
  }, [open, box, region, portalId, formId])

  return (
    <>
      <button
        ref={button}
        type="button"
        className={className}
        aria-haspopup="dialog"
        onClick={() => {
          setStatus('loading')
          setOpen(true)
        }}
      >
        {label}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="hs-dlg"
          showCloseButton
          onCloseAutoFocus={(e) => {
            // Back to the button that opened it, however it was opened.
            e.preventDefault()
            button.current?.focus()
          }}
        >
          <div className="dlg">
            <DialogTitle asChild>
              <h2>{title || label}</h2>
            </DialogTitle>
            <DialogDescription
              className={status === 'ready' ? 'sr' : status === 'error' ? 'sub err' : 'sub'}
              role="status"
            >
              {status === 'error'
                ? t('formError')
                : status === 'loading'
                  ? t('formLoading')
                  : label}
            </DialogDescription>
            <div ref={setBox} className="hs-form" hidden={status === 'error'} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
