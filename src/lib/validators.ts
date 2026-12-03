/**
 * Zod schemas shared by the browser (React Hook Form) and, from Phase 2, the
 * server actions, so both validate the same way (spec §7a, §7c). Client-safe.
 * Error copy follows the live site (design/reference-live.html).
 */
import { z } from 'zod'

import { CANCEL_NOTE_MAX, CANCEL_REASON_KEYS, ROLES, SIZES } from '@/data/options'

const emailField = (message: string) =>
  z.string().trim().toLowerCase().pipe(z.email({ message }).max(254, { message }))

export const profileSchema = z.object({
  fullName: z.string().trim().min(1, 'Add your name.').max(120, 'Add your name.'),
  email: emailField('Add a valid work email, like name@company.com.'),
  company: z.string().trim().min(1, 'Add your company name.').max(160, 'Add your company name.'),
  role: z.enum(ROLES, { message: 'Choose your role.' }),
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
  email: emailField('Enter a valid email, like name@company.com.'),
})
export type SubscribeInput = z.infer<typeof subscribeSchema>

/** "Remove from My events" reason (the note is only kept for "Other"). */
export const cancelSchema = z
  .object({
    reason: z.enum(CANCEL_REASON_KEYS, { message: 'Choose a reason.' }),
    note: z
      .string()
      .trim()
      .max(CANCEL_NOTE_MAX, `Keep it under ${CANCEL_NOTE_MAX} characters.`)
      .optional()
      .default(''),
  })
  .transform((v) => ({ ...v, note: v.reason === 'other' ? v.note : '' }))
export type CancelInput = z.input<typeof cancelSchema>
export type Cancel = z.output<typeof cancelSchema>
