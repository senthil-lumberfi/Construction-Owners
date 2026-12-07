/**
 * Email text in the recipient's site locale (messages/<locale>.json `emails`). Emails
 * are rendered outside a page request, so they get their own translator.
 */
import { createTranslator } from 'next-intl'

import type { Locale } from '@/lib/locales'

import ca from '../../messages/ca.json'
import us from '../../messages/us.json'

// Both files have the same keys (messages.test.ts), so one type covers both.
const MESSAGES: Record<Locale, typeof us> = { us, ca }

export const emailText = (locale: Locale) =>
  createTranslator({ locale, messages: MESSAGES[locale], namespace: 'emails' })

export type EmailText = ReturnType<typeof emailText>
