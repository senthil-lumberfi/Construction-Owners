/**
 * Email text in the recipient's site locale (messages/<locale>.json `emails`). Emails
 * are rendered outside a page request, so they get their own translator.
 */
import { createTranslator } from 'next-intl'

import type { Locale } from '@/lib/locales'
import { messagesFor } from '@/lib/messages'

export const emailText = (locale: Locale) =>
  createTranslator({ locale, messages: messagesFor(locale), namespace: 'emails' })

export type EmailText = ReturnType<typeof emailText>
