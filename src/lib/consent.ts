/**
 * CASL (Canada's anti-spam law): alert sign-ups on the Canada site need express
 * consent, a checkbox that starts unticked. Each subscription stores when, the
 * visitor's country (from their IP) and which wording they agreed to.
 *
 * The wording shown is messages/ca.json `alerts.consent`. When it changes, add a new
 * version here (keep the old ones: stored subscriptions point at them); a test fails
 * if the message and the current version's text differ. Client-safe.
 */
import { countryOf } from './locales.ts'

export const ALERT_CONSENT_VERSIONS = {
  'ca-alerts-2026-12':
    'Yes, email me updates about Canadian construction events. Unsubscribe any time.',
} as const

export type AlertConsentVersion = keyof typeof ALERT_CONSENT_VERSIONS

/** The version stored with new consents. */
export const ALERT_CONSENT_VERSION: AlertConsentVersion = 'ca-alerts-2026-12'

/** Does an alert sign-up on this site need the consent box? */
export const needsAlertConsent = (locale: string | null | undefined) => countryOf(locale) === 'ca'
