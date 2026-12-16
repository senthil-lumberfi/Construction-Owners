'use client'

/**
 * "Tell us who you are" (design `#lead`). Radix Dialog handles the focus
 * trap, Escape and focus return; React Hook Form + Zod validate with the schema
 * the server uses.
 *
 * "I'm going" opens it every time, prefilled with the newest RSVP's details on
 * this device; "Not you? Use a different email" clears the form.
 */
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

import { PrivacyNote } from '@/components/PrivacyNote'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { ROLES, ROLE_KEYS, SIZES, SIZE_KEYS, type Role } from '@/data/options'
import { needsExpressConsent } from '@/lib/consent'
import { useCurrentLocale } from '@/lib/use-routes'
import { useErrorText } from '@/lib/use-error-text'
import {
  PROFILE_FIELD_ORDER,
  profileSchema,
  type Profile,
  type ProfileInput,
} from '@/lib/validators'

export interface SegmentOption {
  slug: string
  label: string
}

export type ProfileReason = 'going' | 'guide'

const DEFAULTS: ProfileInput = {
  fullName: '',
  email: '',
  company: '',
  role: '' as Role,
  fieldEmployees: SIZES[0],
  mainSegment: '',
  emailOptIn: true,
}

/** Canada (CASL): the email opt-in starts unticked; the US keeps it ticked. */
const defaultsFor = (locale: string): ProfileInput => ({
  ...DEFAULTS,
  emailOptIn: !needsExpressConsent(locale),
})

/** Shown under the form: an error, or a note such as "You're already going with …". */
export type DialogMessage = { text: string; tone: 'error' | 'info' } | null

export function ProfileDialog({
  open,
  reason,
  initial,
  onOpenChange,
  onSubmit,
  segments,
}: {
  open: boolean
  /** Why it opened: an RSVP ("I'm going") or a guide download. */
  reason: ProfileReason
  /** Prefill (the newest RSVP on this device); null for an empty form. */
  initial?: Profile | null
  onOpenChange: (open: boolean) => void
  /**
   * Saves the profile; `website` is the honeypot (bots fill it, people never see it).
   * Resolves to a message to show in the dialog, or nothing.
   */
  onSubmit: (profile: Profile, website: string) => Promise<DialogMessage | void> | void
  segments: SegmentOption[]
}) {
  // The parent remounts the dialog each time it opens (via `key`), so the prefill
  // applies once and a refreshed prefill never wipes what's being typed.
  const t = useTranslations('profile')
  const errorText = useErrorText()
  const defaults = defaultsFor(useCurrentLocale())
  const [message, setMessage] = useState<DialogMessage>(null)
  const [prefilled, setPrefilled] = useState(Boolean(initial))
  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<ProfileInput, unknown, Profile>({
    resolver: zodResolver(profileSchema),
    defaultValues: initial ? { ...defaults, ...initial } : defaults,
    shouldFocusError: false,
  })

  function useDifferentEmail() {
    reset(defaults)
    setPrefilled(false)
    setMessage(null)
    setFocus('fullName')
  }

  const firstCode = PROFILE_FIELD_ORDER.map((k) => errors[k]?.message).find(Boolean)
  const firstError = firstCode ? errorText(firstCode) : ''
  const shown = firstError || message?.text || ''
  const info = !firstError && message?.tone === 'info'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby="leadMsg"
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          setFocus('fullName')
        }}
      >
        <form
          className="dlg"
          noValidate
          onSubmit={(e) => {
            const website = String(new FormData(e.currentTarget).get('website') ?? '')
            return handleSubmit(async (profile) => {
              setMessage(null)
              const msg = await onSubmit(profile, website)
              if (msg) setMessage(msg)
            })(e)
          }}
        >
          {/* Honeypot: hidden from people and assistive tech; bots tend to fill it. */}
          <div className="hp" aria-hidden="true">
            <label htmlFor="fWebsite">{t('honeypot')}</label>
            <input id="fWebsite" name="website" type="text" tabIndex={-1} autoComplete="off" />
          </div>
          <DialogTitle asChild>
            <h2 id="leadH" className="display">
              {t('title')}
            </h2>
          </DialogTitle>
          <DialogDescription id="leadMsg" className="sub">
            {reason === 'going' ? t('subGoing') : t('subOnce')}
          </DialogDescription>
          <label htmlFor="lName">{t('fullName')}</label>
          <input
            type="text"
            id="lName"
            autoComplete="name"
            required
            aria-invalid={errors.fullName ? true : undefined}
            {...register('fullName')}
          />
          <label htmlFor="lEmail">{t('email')}</label>
          <input
            type="email"
            id="lEmail"
            autoComplete="email"
            required
            aria-invalid={errors.email ? true : undefined}
            {...register('email')}
          />
          {prefilled ? (
            <button type="button" className="linkbtn not-you" onClick={useDifferentEmail}>
              {t('notYou')}
            </button>
          ) : null}
          <label htmlFor="lCo">{t('company')}</label>
          <input
            type="text"
            id="lCo"
            autoComplete="organization"
            required
            aria-invalid={errors.company ? true : undefined}
            {...register('company')}
          />
          <label htmlFor="lRole">{t('role')}</label>
          <select
            id="lRole"
            required
            aria-invalid={errors.role ? true : undefined}
            {...register('role')}
          >
            <option value="">{t('chooseOne')}</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {t(`roles.${ROLE_KEYS[r]}`)}
              </option>
            ))}
          </select>
          <div className="two">
            <div>
              <label htmlFor="lSize">{t('fieldEmployees')}</label>
              <select id="lSize" {...register('fieldEmployees')}>
                {SIZES.map((x) => (
                  <option key={x} value={x}>
                    {t(`sizes.${SIZE_KEYS[x]}`)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="lSeg">{t('mainSegment')}</label>
              <select id="lSeg" {...register('mainSegment')}>
                <option value="">{t('chooseOne')}</option>
                {segments.map((x) => (
                  <option key={x.slug} value={x.slug}>
                    {x.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <label className="opt">
            <input type="checkbox" id="lOpt" {...register('emailOptIn')} /> {t('optIn')}
          </label>
          <div className={info ? 'err info' : 'err'} id="leadErr" role="alert">
            {shown}
          </div>
          <div className="foot">
            <button type="button" className="btn sec" onClick={() => onOpenChange(false)}>
              {t('cancel')}
            </button>
            <button type="submit" className="btn pri" disabled={isSubmitting}>
              {t('continue')}
            </button>
          </div>
          <PrivacyNote />
        </form>
      </DialogContent>
    </Dialog>
  )
}
