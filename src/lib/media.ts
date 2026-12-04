/**
 * next/image helpers for Payload media. Client-safe.
 *
 * `mediaLoader` makes next/image use Payload's generated sizes (thumb 400, card
 * 800, large 1600 px, WebP) instead of resizing again: for each width in the
 * srcset it returns the smallest size at least that wide, or the original.
 */
import type { ImageLoader } from 'next/image'

import type { MediaRef } from '@/lib/types'

export function mediaLoader(ref: MediaRef): ImageLoader {
  return ({ width }) => {
    const fit = ref.sizes?.find((z) => z.width >= width)
    const url = fit?.url ?? ref.url
    // The width in the query keeps each srcset entry distinct (Payload ignores it).
    return `${url}${url.includes('?') ? '&' : '?'}w=${width}`
  }
}

/** `object-position` from the editor's focal point (centre when unset). */
export function focalPosition(ref: MediaRef): string {
  return `${ref.focalX ?? 50}% ${ref.focalY ?? 50}%`
}
