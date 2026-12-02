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

/** "Who's going" role groups (spec §6). */
export const ROLE_GROUPS = [
  { key: 'owners', label: 'Owners', roles: ['Owner or CEO'] },
  { key: 'finance', label: 'Finance leaders', roles: ['CFO or controller', 'Payroll or HR'] },
  {
    key: 'operations',
    label: 'Operations',
    roles: ['Operations or field leader', 'Project manager'],
  },
  { key: 'others', label: 'Others', roles: ['Vendor or partner', 'Other'] },
] as const satisfies readonly { key: string; label: string; roles: readonly Role[] }[]
export type RoleGroupKey = (typeof ROLE_GROUPS)[number]['key']

export function roleGroupOf(role: Role): RoleGroupKey {
  return ROLE_GROUPS.find((g) => (g.roles as readonly Role[]).includes(role))?.key ?? 'others'
}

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
