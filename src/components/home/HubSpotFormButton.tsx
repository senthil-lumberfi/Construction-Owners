'use client'

/**
 * A button that opens a HubSpot form in a popup ("Run an event" block, action
 * "HubSpot form"). The HubSpot forms script is a third-party script: it's loaded only
 * when the button is clicked, never with the page, and only once per page.
 * The popup is the site's Radix dialog (focus trap, Escape, close button, scroll lock,
 * focus back on the button). If the script or the form doesn't load, it says so.
 */
import { useTranslations } from 'next-intl'
import { useEffect, useId, useRef, useState } from 'react'

import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { hubSpotScriptUrl, type HubSpotRegion } from '@/lib/run-event'

type HubSpotForms = {
  forms: {
    create: (opts: {
      region: string
      portalId: string
      formId: string
      target: string
      onFormReady?: () => void
    }) => void
  }
}
declare global {
  interface Window {
    hbspt?: HubSpotForms
  }
}

/** How long the form may take to appear before the popup shows the error. */
const LOAD_TIMEOUT_MS = 15000

const scripts = new Map<string, Promise<void>>()

/** Adds the script once; a failed load can be tried again on the next click. */
function loadScript(src: string): Promise<void> {
  if (window.hbspt?.forms) return Promise.resolve()
  let p = scripts.get(src)
  if (!p) {
    p = new Promise<void>((resolve, reject) => {
      const el = document.createElement('script')
      el.src = src
      el.async = true
      el.onload = () => (window.hbspt?.forms ? resolve() : reject(new Error('no hbspt')))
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
  // The form's container, once the popup has rendered it.
  const [target, setTarget] = useState<HTMLDivElement | null>(null)
  const targetId = `hs-form-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`

  useEffect(() => {
    if (!open || !target) return
    let done = false
    const fail = () => {
      if (!done) {
        done = true
        setStatus('error')
      }
    }
    const timer = window.setTimeout(fail, LOAD_TIMEOUT_MS)
    loadScript(hubSpotScriptUrl(region))
      .then(() => {
        if (done) return
        window.hbspt!.forms.create({
          region,
          portalId,
          formId,
          target: `#${targetId}`,
          onFormReady: () => {
            if (done) return
            done = true
            window.clearTimeout(timer)
            setStatus('ready')
          },
        })
      })
      .catch(fail)
    return () => {
      done = true
      window.clearTimeout(timer)
    }
  }, [open, target, region, portalId, formId, targetId])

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
            <DialogDescription className={status === 'ready' ? 'sr' : 'sub'} role="status">
              {status === 'error'
                ? t('formError')
                : status === 'loading'
                  ? t('formLoading')
                  : label}
            </DialogDescription>
            <div id={targetId} ref={setTarget} className="hs-form" hidden={status === 'error'} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
