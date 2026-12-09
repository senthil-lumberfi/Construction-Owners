/**
 * Zod schemas shared by the browser (React Hook Form) and, from Phase 2, the
 * server actions, so both validate the same way (spec §7a, §7c). Client-safe.
 * Error messages are keys in messages/<locale>.json `errors` (e.g. "email"), so
 * each site shows its own wording; see useErrorText().
 */
import { z } from 'zod'

import { CANCEL_NOTE_MAX, CANCEL_REASON_KEYS, ROLES, SIZES } from '@/data/options'

const emailField = (message: string) =>
  z.string().trim().toLowerCase().pipe(z.email({ message }).max(254, { message }))

export const profileSchema = z.object({
  fullName: z.string().trim().min(1, 'name').max(120, 'name'),
  email: emailField('email'),
  company: z.string().trim().min(1, 'company').max(160, 'company'),
  role: z.enum(ROLES, { message: 'role' }),
  fieldEmployees: z.enum(SIZES),
  /** Segment slug, optional. */
  mainSegment: z.string().trim().max(80).optional().default(''),
  emailOptIn: z.boolean(),
})

/** Field order for showing the first error only (live site shows one at a time). */
export const PROFILE_FIELD_ORDER = ['fullName', 'email', 'company', 'role'] as const

/** Raw form values (role may still be empty before validation). */
export type ProfileInput = z.input<typeof profileSchema>
export type Profile = z.output<typeof profileSchema>

export const subscribeSchema = z.object({
  email: emailField('alertEmail'),
  /** Canada site: the CASL consent box (checked on the server per site). */
  consent: z.boolean().optional().default(false),
})
export type SubscribeInput = z.input<typeof subscribeSchema>

/** "Remove from My events" reason (the note is only kept for "Other"). */
export const cancelSchema = z
  .object({
    reason: z.enum(CANCEL_REASON_KEYS, { message: 'reason' }),
    note: z.string().trim().max(CANCEL_NOTE_MAX, 'noteTooLong').optional().default(''),
  })
  .transform((v) => ({ ...v, note: v.reason === 'other' ? v.note : '' }))
export type CancelInput = z.input<typeof cancelSchema>
export type Cancel = z.output<typeof cancelSchema>
