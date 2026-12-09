/**
 * The message files (messages/<locale>.json) for code that runs outside a page
 * request: emails and generated images. Pages use next-intl's request config.
 */
import { createTranslator } from 'next-intl'

import ca from '../../messages/ca.json'
import us from '../../messages/us.json'
import type { Locale } from './locales'

// Both files have the same keys (messages.test.ts), so one type covers both.
const MESSAGES: Record<Locale, typeof us> = { us, ca }

export const messagesFor = (locale: Locale) => MESSAGES[locale]

/** Translator for the `og` namespace (generated preview images). */
export const ogText = (locale: Locale) =>
  createTranslator({ locale, messages: MESSAGES[locale], namespace: 'og' })
