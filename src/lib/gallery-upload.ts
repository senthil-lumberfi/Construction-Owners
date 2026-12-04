/**
 * Rules for "Bulk add photos" on the event gallery (src/components/admin/GalleryBulkAdd).
 * Pure, so they can be unit-tested.
 */

export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const MAX_PHOTO_MB = 20
export const MAX_PHOTO_BYTES = MAX_PHOTO_MB * 1024 * 1024
export const MAX_BATCH = 50

/** Recommended gallery photo: 3:2 landscape, at least this size. */
export const BEST_WIDTH = 1800
export const BEST_HEIGHT = 1200
const BEST_RATIO = 3 / 2
/** "Roughly 3:2": within 5% of it. */
const RATIO_TOLERANCE = 0.05

const EXTENSIONS: Record<string, (typeof PHOTO_TYPES)[number]> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}

/** The photo's type: the browser's, or from the extension when the browser gives none. */
export function photoType(name: string, type: string): string {
  if (type) return type
  return EXTENSIONS[name.split('.').pop()?.toLowerCase() ?? ''] ?? ''
}

/** Why a file can't be uploaded, or null when it's fine. */
export function rejectReason(file: { name: string; type: string; size: number }): string | null {
  if (!(PHOTO_TYPES as readonly string[]).includes(photoType(file.name, file.type))) {
    return 'Not a JPG, PNG or WebP photo.'
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return `Too large (${(file.size / 1024 / 1024).toFixed(1)} MB). The limit is ${MAX_PHOTO_MB} MB.`
  }
  if (file.size === 0) return 'The file is empty.'
  return null
}

/**
 * Compares a picked file with a stored one by name and size. Stored names are
 * cleaned up on upload (spaces → dashes, "-1" added when the name was taken), so
 * both sides are reduced to letters and digits first.
 */
export function photoKey(name: string, size: number): string {
  const dot = name.lastIndexOf('.')
  const base = dot > 0 ? name.slice(0, dot) : name
  const ext = dot > 0 ? name.slice(dot + 1) : ''
  const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '')
  return `${clean(base)}.${clean(ext)}:${size}`
}

/** Stored names may carry a "-1", "-2"… suffix; this gives the key both ways. */
export function storedPhotoKeys(filename: string, size: number): string[] {
  const unsuffixed = filename.replace(/-\d+(\.[^.]+)$/, '$1')
  return [...new Set([photoKey(filename, size), photoKey(unsuffixed, size)])]
}

/** Default alt text for the photo that becomes gallery row `n` (1-based). */
export function defaultAlt(eventName: string | null | undefined, n: number): string {
  const name = eventName?.trim()
  return `${name || 'Event'} photo ${n}`
}

/** A failed upload's message, in words an editor can act on. */
export function uploadErrorMessage(err: unknown): string {
  const message = err instanceof Error ? err.message : ''
  // fetch() and @vercel/blob report a dropped connection like this.
  if (err instanceof TypeError || /failed to fetch|networkerror|load failed|network/i.test(message))
    return 'Couldn’t reach the server. Check your connection, then use Retry.'
  if (/initialize .*client upload/i.test(message))
    return 'Couldn’t start the upload. Check you’re still logged in, then use Retry.'
  if (/vercel blob/i.test(message)) return 'The photo couldn’t be stored. Use Retry.'
  return message || 'Upload failed. Use Retry.'
}

/** Why a gallery photo isn't ideal (shape or size), or null. A warning only. */
export function photoWarning(width?: number | null, height?: number | null): string | null {
  if (!width || !height) return null
  const problems: string[] = []
  if (Math.abs(width / height / BEST_RATIO - 1) > RATIO_TOLERANCE) problems.push('not 3:2')
  if (width < BEST_WIDTH || height < BEST_HEIGHT)
    problems.push(`smaller than ${BEST_WIDTH}×${BEST_HEIGHT}`)
  return problems.length ? `${width}×${height}, ${problems.join(' and ')}` : null
}
