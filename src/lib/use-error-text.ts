'use client'

import { useTranslations } from 'next-intl'
import { useCallback } from 'react'

import { CANCEL_NOTE_MAX } from '@/data/options'

/**
 * Error codes from the form schemas (src/lib/validators) and the server actions
 * ("eventGone", "needProfile"…) → this site's wording (messages `errors`). Anything
 * unknown shows the generic "Something went wrong".
 */
export function useErrorText() {
  const t = useTranslations('errors')
  return useCallback(
    (code?: string | null) =>
      code && t.has(code) ? t(code, { max: CANCEL_NOTE_MAX }) : t('generic'),
    [t],
  )
}
