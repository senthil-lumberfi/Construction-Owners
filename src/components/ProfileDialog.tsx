'use client'

/**
 * "Tell us who you are" (reference `#lead`). Radix Dialog handles the focus trap,
 * Escape and focus return; React Hook Form + Zod validate with the same schema
 * the server uses from Phase 2.
 */
import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'

import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { ROLES, SIZES, type Role } from '@/data/options'
import { PROFILE_ERROR, profileSchema, type Profile, type ProfileInput } from '@/lib/validators'

export interface SegmentOption {
  slug: string
  label: string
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
  onOpenChange,
  onSubmit,
  segments,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (profile: Profile) => void
  segments: SegmentOption[]
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, submitCount },
  } = useForm<ProfileInput, unknown, Profile>({
    resolver: zodResolver(profileSchema),
    defaultValues: DEFAULTS,
  })

  // Fresh form (and no stale error) every time the dialog opens.
  useEffect(() => {
    if (open) reset(DEFAULTS)
  }, [open, reset])

  const hasErrors = submitCount > 0 && Object.keys(errors).length > 0
  const invalid = (k: keyof ProfileInput) => (errors[k] ? true : undefined)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby="leadSub">
        <form className="dlg" noValidate onSubmit={handleSubmit(onSubmit)}>
          <DialogTitle className="display" asChild>
            <h2>Tell us who you are</h2>
          </DialogTitle>
          <DialogDescription id="leadSub" className="sub">
            You only need to do this once.
          </DialogDescription>

          <label htmlFor="lName">Full name</label>
          <input
            type="text"
            id="lName"
            autoComplete="name"
            aria-invalid={invalid('fullName')}
            {...register('fullName')}
          />

          <label htmlFor="lEmail">Work email</label>
          <input
            type="email"
            id="lEmail"
            autoComplete="email"
            aria-invalid={invalid('email')}
            {...register('email')}
          />

          <label htmlFor="lCo">Company</label>
          <input
            type="text"
            id="lCo"
            autoComplete="organization"
            aria-invalid={invalid('company')}
            {...register('company')}
          />

          <label htmlFor="lRole">Your role</label>
          <select id="lRole" aria-invalid={invalid('role')} {...register('role')}>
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
                {SIZES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="lSeg">Main segment</label>
              <select id="lSeg" {...register('mainSegment')}>
                <option value="">Choose one</option>
                {segments.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="opt">
            <input type="checkbox" {...register('emailOptIn')} /> Send me updates about the events I
            pick
          </label>

          <div className="err" role="alert">
            {hasErrors ? PROFILE_ERROR : ''}
          </div>

          <div className="foot">
            <button type="button" className="btn sec" onClick={() => onOpenChange(false)}>
              Cancel
            </button>
            <button type="submit" className="btn pri">
              Continue
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
