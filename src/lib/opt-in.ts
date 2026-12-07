/**
 * The visitor's email opt-in fields on a profile save. A profile typed in the popup
 * sets the opt-in; ticking it again re-enables email after an unsubscribe (not
 * after a bounce). `restore` re-sends a profile saved in this browser (no form was
 * shown), so it keeps the stored choice: a stale copy can't undo an unsubscribe.
 * Client-safe, no imports.
 */
export type EmailStatus = 'ok' | 'bounced' | 'unsubscribed'

export type StoredOptIn = {
  emailOptIn?: boolean | null
  optInAt?: string | null
  emailStatus?: EmailStatus | null
}

export function optInFields(
  submitted: boolean,
  existing: StoredOptIn | null | undefined,
  { restore = false, now = new Date().toISOString() }: { restore?: boolean; now?: string } = {},
): { emailOptIn: boolean; optInAt: string | null; emailStatus: EmailStatus } {
  const emailOptIn = restore && existing ? Boolean(existing.emailOptIn) : submitted
  return {
    emailOptIn,
    // Keep the first opt-in date.
    optInAt: emailOptIn ? (existing?.optInAt ?? now) : null,
    emailStatus:
      !restore && emailOptIn && existing?.emailStatus === 'unsubscribed'
        ? 'ok'
        : (existing?.emailStatus ?? 'ok'),
  }
}
