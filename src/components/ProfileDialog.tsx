'use client'

/**
 * "Tell us who you are" (live site `#leadDlg`). Radix Dialog handles the focus
 * trap, Escape and focus return; React Hook Form + Zod validate with the schema
 * the server uses from Phase 2. Message and submit label depend on the action.
 */
import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'

import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { ROLES, SIZES, type Role } from '@/data/options'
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

const COPY: Record<ProfileReason, { message: string; submit: string }> = {
  going: {
    message:
      'You only need to do this once. It lets us send you event updates and powers the “who’s going” counts on each event.',
    submit: 'Mark me as going',
  },
  guide: {
    message:
      'Your guide downloads right after this. You only need to do this once, and it powers the “who’s going” counts on each event.',
    submit: 'Download guide',
  },
}

const DEFAULTS: ProfileInput = {
  fullName: '',
  email: '',
  company: '',
  role: '' as Role,
  fieldEmployees: SIZES[0],
  mainSegment: '',
  emailOptIn: true,
}

export function ProfileDialog({
  open,
  reason,
  onOpenChange,
  onSubmit,
  segments,
}: {
  open: boolean
  reason: ProfileReason
  onOpenChange: (open: boolean) => void
  /** Saves the profile; `website` is the honeypot (bots fill it, people never see it). */
  onSubmit: (profile: Profile, website: string) => Promise<void> | void
  segments: SegmentOption[]
}) {
  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<ProfileInput, unknown, Profile>({
    resolver: zodResolver(profileSchema),
    defaultValues: DEFAULTS,
    shouldFocusError: false,
  })

  useEffect(() => {
    if (open) reset(DEFAULTS)
  }, [open, reset])

  const firstError = PROFILE_FIELD_ORDER.map((k) => errors[k]?.message).find(Boolean) ?? ''
  const copy = COPY[reason]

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
            return handleSubmit((profile) => onSubmit(profile, website))(e)
          }}
        >
          {/* Honeypot: hidden from people and assistive tech; bots tend to fill it. */}
          <div className="hp" aria-hidden="true">
            <label htmlFor="fWebsite">Website</label>
            <input id="fWebsite" name="website" type="text" tabIndex={-1} autoComplete="off" />
          </div>
          <DialogTitle asChild>
            <h2 id="leadTitle">Tell us who you are</h2>
          </DialogTitle>
          <DialogDescription id="leadMsg" className="m">
            {copy.message}
          </DialogDescription>
          <div className="two">
            <div className="field">
              <label htmlFor="fName">Full name</label>
              <input
                id="fName"
                autoComplete="name"
                required
                aria-invalid={errors.fullName ? true : undefined}
                {...register('fullName')}
              />
            </div>
            <div className="field">
              <label htmlFor="fEmail">Work email</label>
              <input
                id="fEmail"
                type="email"
                autoComplete="email"
                required
                aria-invalid={errors.email ? true : undefined}
                {...register('email')}
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="fCompany">Company</label>
            <input
              id="fCompany"
              autoComplete="organization"
              required
              aria-invalid={errors.company ? true : undefined}
              {...register('company')}
            />
          </div>
          <div className="two">
            <div className="field">
              <label htmlFor="fRole">Your role</label>
              <select
                id="fRole"
                required
                aria-invalid={errors.role ? true : undefined}
                {...register('role')}
              >
                <option value="">Choose one</option>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="fCrew">Field employees</label>
              <select id="fCrew" {...register('fieldEmployees')}>
                {SIZES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="fTrade">Main segment</label>
            <select id="fTrade" {...register('mainSegment')}>
              <option value="">Choose one</option>
              {segments.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <label className="chk">
            <input type="checkbox" {...register('emailOptIn')} /> Send me updates about the events I
            pick
          </label>
          <div className="err" role="alert">
            {firstError}
          </div>
          <div className="row">
            <button type="button" className="btn ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={isSubmitting}>
              {copy.submit}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
