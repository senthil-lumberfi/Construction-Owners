/**
 * Event video links: one parser for every format editors paste, plus the player
 * and thumbnail addresses built from it. Client-safe; no React.
 *
 * Accepted:
 * - YouTube: youtube.com/watch?v=ID (extra params such as &t=30s or &list= are
 *   fine), youtu.be/ID, youtube.com/shorts/ID, /embed/ID, /live/ID, /v/ID,
 *   m.youtube.com and youtube-nocookie.com, with or without www and https.
 *   The start time comes from t= or start= (seconds, or 1h2m3s).
 * - Vimeo: vimeo.com/ID, vimeo.com/channels/…/ID, player.vimeo.com/video/ID
 *   (start from #t=30s).
 * - Video files: an address ending in .mp4, .webm, .mov or .m4v (an uploaded file).
 */

export type VideoProvider = 'youtube' | 'vimeo' | 'file'

export interface ParsedVideo {
  provider: VideoProvider
  /** YouTube / Vimeo video id; for files, the file address. */
  id: string
  /** Where playback starts (0 = the beginning). */
  startSeconds: number
  /** YouTube Shorts (portrait video). */
  vertical?: boolean
}

const YT_ID = /^[A-Za-z0-9_-]{11}$/
const YT_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
])
const FILE_EXT = /\.(mp4|webm|mov|m4v)$/i

/** "42", "42s", "1m30s", "1h2m3s" → seconds; anything else → 0. */
export function parseTime(value: string | null | undefined): number {
  const v = (value ?? '').trim().toLowerCase()
  if (!v) return 0
  if (/^\d+$/.test(v)) return Number(v)
  const m = v.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/)
  if (!m || !(m[1] || m[2] || m[3])) return 0
  return Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0)
}

function toUrl(raw: string): URL | null {
  const v = raw.trim()
  if (!v || /\s/.test(v)) return null
  try {
    // A site-relative address (an uploaded file) or a link pasted without https://.
    if (v.startsWith('/')) return new URL(v, 'https://local.invalid')
    return new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(v) ? v : `https://${v}`)
  } catch {
    return null
  }
}

function startFrom(u: URL): number {
  const hash = new URLSearchParams(u.hash.replace(/^#/, ''))
  return parseTime(u.searchParams.get('t') ?? u.searchParams.get('start') ?? hash.get('t'))
}

export function parseVideoUrl(url: string | null | undefined): ParsedVideo | null {
  if (!url) return null
  const u = toUrl(url)
  if (!u || !/^https?:$/.test(u.protocol)) return null
  const host = u.hostname.toLowerCase()
  const parts = u.pathname.split('/').filter(Boolean)
  const startSeconds = startFrom(u)

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    const id = parts[0]
    return id && YT_ID.test(id) ? { provider: 'youtube', id, startSeconds } : null
  }
  if (YT_HOSTS.has(host)) {
    let id: string | null = null
    let vertical = false
    if (parts[0] === 'watch') id = u.searchParams.get('v')
    else if (['shorts', 'embed', 'live', 'v'].includes(parts[0] ?? '')) {
      id = parts[1] ?? null
      vertical = parts[0] === 'shorts'
    }
    if (!id || !YT_ID.test(id)) return null
    return vertical
      ? { provider: 'youtube', id, startSeconds, vertical }
      : { provider: 'youtube', id, startSeconds }
  }
  if (host === 'vimeo.com' || host === 'www.vimeo.com' || host === 'player.vimeo.com') {
    const id = [...parts].reverse().find((p) => /^\d+$/.test(p))
    return id ? { provider: 'vimeo', id, startSeconds } : null
  }
  if (FILE_EXT.test(u.pathname)) {
    const id =
      u.origin === 'https://local.invalid' ? `${u.pathname}${u.search}` : u.href.split('#')[0]
    return { provider: 'file', id, startSeconds }
  }
  return null
}

/** Player address, loaded only once the visitor presses play (autoplays). */
export function embedSrc(v: ParsedVideo): string {
  if (v.provider === 'youtube') {
    const start = v.startSeconds ? `&start=${v.startSeconds}` : ''
    return `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0${start}`
  }
  if (v.provider === 'vimeo') {
    return `https://player.vimeo.com/video/${v.id}?autoplay=1${v.startSeconds ? `#t=${v.startSeconds}s` : ''}`
  }
  return v.startSeconds ? `${v.id}#t=${v.startSeconds}` : v.id
}

/** Automatic thumbnails, best first (YouTube only; others need an uploaded one). */
export function autoThumbnails(v: ParsedVideo): string[] {
  if (v.provider !== 'youtube') return []
  return ['maxresdefault', 'hqdefault'].map((q) => `https://i.ytimg.com/vi/${v.id}/${q}.jpg`)
}

export const VIDEO_URL_ERROR = 'Paste a YouTube link, e.g. https://www.youtube.com/watch?v=…'

/** Payload validator for the Video URL field: empty (hides the video) or a link we can play. */
export function validateVideoUrl(value: string | null | undefined): true | string {
  if (!value || !value.trim()) return true
  return parseVideoUrl(value) ? true : VIDEO_URL_ERROR
}
