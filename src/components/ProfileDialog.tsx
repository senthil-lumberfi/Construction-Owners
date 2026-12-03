'use client'

/**
 * "Tell us who you are" (design `#lead`). Radix Dialog handles the focus
 * trap, Escape and focus return; React Hook Form + Zod validate with the schema
 * the server uses.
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
  onOpenChange,
  onSubmit,
  segments,
}: {
  open: boolean
  /** Why it opened (going / guide); the design uses the same text for both. */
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
            <h2 id="leadH" className="display">
              Tell us who you are
            </h2>
          </DialogTitle>
          <DialogDescription id="leadMsg" className="sub">
            You only need to do this once.
          </DialogDescription>
          <label htmlFor="lName">Full name</label>
          <input
            type="text"
            id="lName"
            autoComplete="name"
            required
            aria-invalid={errors.fullName ? true : undefined}
            {...register('fullName')}
          />
          <label htmlFor="lEmail">Work email</label>
          <input
            type="email"
            id="lEmail"
            autoComplete="email"
            required
            aria-invalid={errors.email ? true : undefined}
            {...register('email')}
          />
          <label htmlFor="lCo">Company</label>
          <input
            type="text"
            id="lCo"
            autoComplete="organization"
            required
            aria-invalid={errors.company ? true : undefined}
            {...register('company')}
          />
          <label htmlFor="lRole">Your role</label>
          <select
            id="lRole"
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
          <div className="two">
            <div>
              <label htmlFor="lSize">Field employees</label>
              <select id="lSize" {...register('fieldEmployees')}>
                {SIZES.map((x) => (
                  <option key={x} value={x}>
                    {x}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="lSeg">Main segment</label>
              <select id="lSeg" {...register('mainSegment')}>
                <option value="">Choose one</option>
                {segments.map((x) => (
                  <option key={x.slug} value={x.slug}>
                    {x.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <label className="opt">
            <input type="checkbox" id="lOpt" {...register('emailOptIn')} /> Send me updates about
            the events I pick
          </label>
          <div className="err" id="leadErr" role="alert">
            {firstError}
          </div>
          <div className="foot">
            <button type="button" className="btn sec" onClick={() => onOpenChange(false)}>
              Cancel
            </button>
            <button type="submit" className="btn pri" disabled={isSubmitting}>
              Continue
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
