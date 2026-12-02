/**
 * Zod schemas shared by the browser (React Hook Form) and, from Phase 2, the
 * server actions, so both validate the same way (spec §7a, §7c). Client-safe.
 */
import { z } from 'zod'

import { ROLES, SIZES } from '@/data/options'

/** Shown for any profile validation failure (reference copy). */
export const PROFILE_ERROR = 'Add your name, a work email, your company and your role to continue.'

const email = z.string().trim().toLowerCase().pipe(z.email().max(254))

export const profileSchema = z.object({
  fullName: z.string().trim().min(1).max(120),
  email,
  company: z.string().trim().min(1).max(160),
  role: z.enum(ROLES),
  fieldEmployees: z.enum(SIZES),
  /** Segment slug, optional. */
  mainSegment: z.string().trim().max(80).optional().default(''),
  emailOptIn: z.boolean(),
})

/** Raw form values (role may still be empty before validation). */
export type ProfileInput = z.input<typeof profileSchema>
export type Profile = z.output<typeof profileSchema>

export const subscribeSchema = z.object({
  email,
})
export type SubscribeInput = z.infer<typeof subscribeSchema>
