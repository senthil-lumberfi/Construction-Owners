'use client'

/**
 * Browser downloads shared by the event page and My events: the profile-gated
 * planning guide (live `downloadGuide`) and a plain file save.
 */
import { useToast, useVisitor } from '@/components/VisitorProvider'
import { guideFilename, guideHTML } from '@/lib/guide-file'
import { visitorStore } from '@/lib/local-store'
import type { Event, Sponsor } from '@/lib/types'

/** Saves text as a file via a temporary link. Returns false when the browser refuses. */
export function saveFile(filename: string, data: string, type: string): boolean {
  try {
    const url = URL.createObjectURL(new Blob([data], { type }))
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

export function useGuideDownload(sponsor: Sponsor | null) {
  const { requireProfile, markGuideDownloaded } = useVisitor()
  const toast = useToast()

  return async function downloadGuide(event: Event, related: Event[]) {
    if (!(await requireProfile('guide'))) return
    markGuideDownloaded(event.id)
    const html = guideHTML({
      event,
      related,
      sponsor,
      // Read the store directly: the profile may have been saved a moment ago.
      preparedFor: visitorStore.getSnapshot().me?.fullName ?? null,
    })
    toast(
      saveFile(guideFilename(event), html, 'text/html')
        ? 'Guide downloaded.'
        : 'Downloads aren’t available here. Open this page in a browser to save the guide.',
    )
  }
}
