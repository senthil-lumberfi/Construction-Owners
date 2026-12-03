/**
 * Option lists shared by the profile dialog, validators and (Phase 2) Payload
 * select fields. Values are the reference labels (`ROLES`, `SIZES`, `MONTHS`).
 * Client-safe: no server-only imports.
 */

export const ROLES = [
  'Owner or CEO',
  'CFO or controller',
  'Operations or field leader',
  'Payroll or HR',
  'Project manager',
  'Vendor or partner',
  'Other',
] as const
export type Role = (typeof ROLES)[number]

export const SIZES = ['Prefer not to say', '1–24', '25–99', '100–249', '250–999', '1,000+'] as const
export type FieldEmployees = (typeof SIZES)[number]

/** "Who's going" breakdown labels, one per role (live site `ROLES`). */
export const ROLE_PLURALS: Record<Role, string> = {
  'Owner or CEO': 'Owners and CEOs',
  'CFO or controller': 'CFOs and controllers',
  'Operations or field leader': 'Operations leaders',
  'Payroll or HR': 'Payroll and HR',
  'Project manager': 'Project managers',
  'Vendor or partner': 'Vendors and partners',
  Other: 'Other roles',
}

/** Why a visitor removed an event from My events (value → label shown to them). */
export const CANCEL_REASONS = {
  'not-attending': 'I’m no longer attending',
  dates: 'The dates don’t work for me',
  travel: 'Travel cost or distance',
  mistake: 'I added it by mistake',
  'prefer-not': 'Prefer not to say',
  other: 'Other',
} as const
export type CancelReason = keyof typeof CANCEL_REASONS
export const CANCEL_REASON_KEYS = Object.keys(CANCEL_REASONS) as CancelReason[]
export const CANCEL_NOTE_MAX = 200

export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const
export const MON = MONTHS.map((m) => m.slice(0, 3))
/** Route slugs for /months/[month], e.g. "january". */
export const MONTH_SLUGS = MONTHS.map((m) => m.toLowerCase())

export const EVENT_YEAR = 2027
