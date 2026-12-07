'use client'

/**
 * "Remove “{event}” from My events?" confirm dialog, opened from any “You’re going ✓”
 * button and the My events Remove link. Same Radix dialog as the profile dialog
 * (focus trap, Escape, focus return). A reason is required; "Other" adds a short
 * note. "Keep it" has the initial focus, and Escape means Keep it.
 * The parent remounts it (via `key`) for each event, which resets the form.
 * When several emails on this device are going, it asks which one to remove; only
 * that email's RSVP goes.
 */
import { useTranslations } from 'next-intl'
import { useRef, useState } from 'react'

import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { CANCEL_NOTE_MAX, CANCEL_REASON_KEYS, type CancelReason } from '@/data/options'
import type { DeviceEmail } from '@/lib/types'
import { useErrorText } from '@/lib/use-error-text'
import { cancelSchema, type Cancel } from '@/lib/validators'

export function RemoveGoingDialog({
  eventName,
  emails = [],
  email = null,
  open,
  onOpenChange,
  onConfirm,
  onCloseAutoFocus,
}: {
  eventName: string
  /** Several device emails going: pick one (masked addresses). */
  emails?: DeviceEmail[]
  /** The one email being removed, masked (shown when the device has several). */
  email?: string | null
  open: boolean
  /** false = Keep it (button, Escape or clicking outside). */
  onOpenChange: (open: boolean) => void
  /** Removes the event for the chosen email; resolves to an error message, or null when done. */
  onConfirm: (cancel: Cancel, visitorId: string | null) => Promise<string | null>
  onCloseAutoFocus?: (e: Event) => void
}) {
  const t = useTranslations('remove')
  const errorText = useErrorText()
  const choose = emails.length > 1
  const [who, setWho] = useState('')
  const firstWho = useRef<HTMLInputElement>(null)
  const [reason, setReason] = useState<CancelReason | ''>('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const keepRef = useRef<HTMLButtonElement>(null)
  const firstRadio = useRef<HTMLInputElement>(null)
  const noteRef = useRef<HTMLInputElement>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    if (choose && !who) {
      setError(t('chooseEmail'))
      firstWho.current?.focus()
      return
    }
    const parsed = cancelSchema.safeParse({ reason: reason || undefined, note })
    if (!parsed.success) {
      const issue = parsed.error.issues[0]
      setError(issue?.message ? errorText(issue.message) : t('chooseReason'))
      if (issue?.path[0] === 'note') noteRef.current?.focus()
      else firstRadio.current?.focus()
      return
    }
    setError('')
    setBusy(true)
    const err = await onConfirm(parsed.data, choose ? who : null)
    setBusy(false)
    if (err) setError(err)
  }

  const invalid = Boolean(error) && !reason && (!choose || Boolean(who))

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          keepRef.current?.focus()
        }}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <form className="dlg" noValidate onSubmit={submit}>
          <DialogTitle asChild>
            <h2 className="display">{t('title', { name: eventName })}</h2>
          </DialogTitle>
          {choose ? (
            <fieldset className="reasons">
              <legend id="rmWho">{t('whichEmail')}</legend>
              <div role="radiogroup" aria-labelledby="rmWho" aria-required="true">
                {emails.map((e, i) => (
                  <label key={e.id} className="radio">
                    <input
                      ref={i === 0 ? firstWho : undefined}
                      type="radio"
                      name="who"
                      value={e.id}
                      checked={who === e.id}
                      onChange={() => {
                        setWho(e.id)
                        setError('')
                      }}
                    />
                    <span>{e.masked}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}
          <fieldset className="reasons">
            <legend id="rmLegend">{t('why')}</legend>
            <div
              role="radiogroup"
              aria-labelledby="rmLegend"
              aria-required="true"
              aria-invalid={invalid || undefined}
              aria-describedby={error ? 'rmErr' : undefined}
            >
              {CANCEL_REASON_KEYS.map((key, i) => (
                <label key={key} className="radio">
                  <input
                    ref={i === 0 ? firstRadio : undefined}
                    type="radio"
                    name="reason"
                    value={key}
                    required
                    checked={reason === key}
                    onChange={() => {
                      setReason(key)
                      setError('')
                    }}
                  />
                  <span>{t(`reasons.${key}`)}</span>
                </label>
              ))}
            </div>
            {reason === 'other' ? (
              <div>
                <label htmlFor="rmOther">{t('other')}</label>
                <input
                  type="text"
                  id="rmOther"
                  ref={noteRef}
                  maxLength={CANCEL_NOTE_MAX}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  aria-describedby="rmCount"
                  autoComplete="off"
                />
                <small id="rmCount" className="count">
                  {note.length}/{CANCEL_NOTE_MAX}
                </small>
              </div>
            ) : null}
          </fieldset>
          <DialogDescription className="note">
            {email ? t('noteEmail', { email }) : t('note')}
          </DialogDescription>
          <div className="err" role="alert" id="rmErr">
            {error}
          </div>
          <div className="foot">
            <button
              ref={keepRef}
              type="button"
              className="btn sec"
              disabled={busy}
              onClick={() => onOpenChange(false)}
            >
              {t('keep')}
            </button>
            <button type="submit" className="btn pri" disabled={busy} aria-busy={busy || undefined}>
              {busy ? t('removing') : t('remove')}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
