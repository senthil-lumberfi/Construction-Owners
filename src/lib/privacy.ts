/**
 * The privacy policy (a static page: src/components/PrivacyPolicy.tsx) and the line
 * under the forms that links to it. Pure and client-safe.
 */

/** Default form note (Navigation & footer → Privacy). */
export const FORM_PRIVACY_NOTE =
  'We use your details to send event updates. See our [Privacy policy].'

/** The form note "… See our [Privacy policy]." split around the words in square brackets. */
export interface NoteParts {
  before: string
  /** The words in [square brackets]; empty when there are none. */
  link: string
  after: string
}

export function noteParts(text: string | null | undefined): NoteParts {
  const value = (text ?? '').trim()
  const m = /^([\s\S]*?)\[([^\]]+)\]([\s\S]*)$/.exec(value)
  if (!m || !m[2].trim()) return { before: value.replace(/[[\]]/g, ''), link: '', after: '' }
  return { before: m[1], link: m[2].trim(), after: m[3].replace(/[[\]]/g, '') }
}
