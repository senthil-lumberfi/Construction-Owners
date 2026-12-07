'use client'

/**
 * Browser downloads shared by the event page and My events: the profile-gated
 * planning guide PDF (spec §7b) and a plain file save.
 */
import { useTranslations } from 'next-intl'

import { useToast, useVisitor } from '@/components/VisitorProvider'
import { visitorStore } from '@/lib/local-store'
import type { Locale } from '@/lib/locales'
import type { Event } from '@/lib/types'
import { useCurrentLocale } from '@/lib/use-routes'

/** Saves a blob as a file via a temporary link. Returns false when the browser refuses. */
export function saveBlob(filename: string, blob: Blob): boolean {
  try {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
    return true
  } catch {
    return false
  }
}

const fetchGuide = (slug: string, locale: Locale) =>
  fetch(`/api/events/${encodeURIComponent(slug)}/guide?locale=${locale}`, {
    credentials: 'same-origin',
  })

export function useGuideDownload() {
  const t = useTranslations('downloads')
  const locale = useCurrentLocale()
  const { requireProfile, markGuideDownloaded } = useVisitor()
  const toast = useToast()

  return async function downloadGuide(event: Event) {
    if (!(await requireProfile('guide'))) return
    toast(t('downloading'))
    let res = await fetchGuide(event.slug, locale).catch(() => null)
    if (res?.status === 401) {
      // The visitor cookie is gone: ask again (or restore the saved profile) and retry.
      visitorStore.forgetVisitor()
      if (!(await requireProfile('guide'))) return
      res = await fetchGuide(event.slug, locale).catch(() => null)
    }
    if (!res?.ok) {
      toast(t('failed'))
      return
    }
    markGuideDownloaded(event.id)
    if (!saveBlob(`${event.slug}-planning-guide.pdf`, await res.blob())) {
      toast(t('unavailable'))
    }
  }
}
