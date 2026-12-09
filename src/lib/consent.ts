/**
 * CASL (Canada's anti-spam law): on the Canada site, email sign-ups need express
 * consent, a checkbox that starts unticked. Two boxes ask for it:
 *
 * - Event alerts (messages `alerts.consent`): stored on the subscription.
 * - The profile's "Send me updates about the events I pick" (messages
 *   `profile.optIn`): stored on the visitor.
 *
 * Each stores when, the visitor's country (from their IP) and which wording they
 * agreed to. When a wording changes in messages/ca.json, add a new version here
 * (keep the old ones: stored consents point at them); a test fails if a message and
 * its current version's text differ. Client-safe.
 */
import { countryOf } from './locales.ts'

export const ALERT_CONSENT_VERSIONS = {
  'ca-alerts-2026-12':
    'Yes, email me updates about Canadian construction events. Unsubscribe any time.',
} as const

export type AlertConsentVersion = keyof typeof ALERT_CONSENT_VERSIONS

/** The version stored with new alert consents. */
export const ALERT_CONSENT_VERSION: AlertConsentVersion = 'ca-alerts-2026-12'

export const OPT_IN_CONSENT_VERSIONS = {
  'ca-optin-2026-12': 'Send me updates about the events I pick',
} as const

export type OptInConsentVersion = keyof typeof OPT_IN_CONSENT_VERSIONS

/** The version stored with new profile opt-in consents. */
export const OPT_IN_CONSENT_VERSION: OptInConsentVersion = 'ca-optin-2026-12'

/** Does an email sign-up on this site need an unticked consent box? */
export const needsExpressConsent = (locale: string | null | undefined) => countryOf(locale) === 'ca'

/** A two-letter country code from Vercel's IP header, or null. */
export const countryCode = (value: string | null | undefined): string | null =>
  value && /^[A-Z]{2}$/.test(value) ? value : null
