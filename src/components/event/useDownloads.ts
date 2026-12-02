'use client'

/**
 * Browser downloads shared by the event page and My events: the profile-gated
 * planning guide PDF (spec §7b) and a plain file save.
 */
import { useToast, useVisitor } from '@/components/VisitorProvider'
import { visitorStore } from '@/lib/local-store'
import type { Event } from '@/lib/types'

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

const fetchGuide = (slug: string) =>
  fetch(`/api/events/${encodeURIComponent(slug)}/guide`, { credentials: 'same-origin' })

export function useGuideDownload() {
  const { requireProfile, markGuideDownloaded } = useVisitor()
  const toast = useToast()

  return async function downloadGuide(event: Event) {
    if (!(await requireProfile('guide'))) return
    toast('Your planning guide is downloading.')
    let res = await fetchGuide(event.slug).catch(() => null)
    if (res?.status === 401) {
      // The visitor cookie is gone: ask again (or restore the saved profile) and retry.
      visitorStore.forgetVisitor()
      if (!(await requireProfile('guide'))) return
      res = await fetchGuide(event.slug).catch(() => null)
    }
    if (!res?.ok) {
      toast('We couldn’t create the guide. Please try again.')
      return
    }
    markGuideDownloaded(event.id)
    if (!saveBlob(`${event.slug}-planning-guide.pdf`, await res.blob())) {
      toast('Downloads aren’t available here. Open this page in a browser to save the guide.')
    }
  }
}
