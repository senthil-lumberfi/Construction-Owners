/**
 * Browser side of the banner rotation. Every banner spot on the page registers here;
 * the live banners are fetched once (cached endpoint) and each waiting spot gets a
 * weighted random pick, in page order, never repeating a banner on the page
 * (src/lib/banners.ts). On phones every spot is narrow. Each site has its own list
 * (banners available in that country, in its locale's wording).
 */
import { assignBanners } from '@/lib/banners'
import type { Locale } from '@/lib/locales'
import type { Banner, SpotShape } from '@/lib/types'

export const bannersEndpoint = (locale: Locale) => `/api/banner-rotation/${locale}`
const PHONE = '(max-width: 760px)'
/** Long-lived tabs fetch the list again after this long. */
const REFRESH_MS = 10 * 60_000

/** What a spot shows: the banner, and the shape it was picked for. */
export interface SpotPick {
  banner: Banner
  shape: SpotShape
}

const spots = new Map<string, { el: HTMLElement; shape: SpotShape }>()
/** Spot id → its pick (null: nothing left for it). No entry yet: still waiting. */
const picks = new Map<string, SpotPick | null>()
const listeners = new Set<() => void>()
const lists = new Map<Locale, { list: Promise<Banner[]>; loadedAt: number }>()
let queued = false
let current: Locale = 'us'

function load(locale: Locale): Promise<Banner[]> {
  const cached = lists.get(locale)
  if (cached && Date.now() - cached.loadedAt <= REFRESH_MS) return cached.list
  const list = fetch(bannersEndpoint(locale))
    .then((r) => (r.ok ? (r.json() as Promise<{ banners?: Banner[] }>) : {}))
    .then((j) => ('banners' in j && Array.isArray(j.banners) ? j.banners : []))
    .catch(() => [])
  lists.set(locale, { list, loadedAt: Date.now() })
  return list
}

const pageOrder = (a: HTMLElement, b: HTMLElement) =>
  a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1

function assign(banners: Banner[]) {
  const waiting = [...spots].filter(([id]) => !picks.has(id))
  if (!waiting.length) return
  waiting.sort(([, a], [, b]) => pageOrder(a.el, b.el))
  const shown = new Set([...picks.values()].flatMap((p) => (p ? [p.banner.id] : [])))
  const phone = window.matchMedia(PHONE).matches
  const shapes = waiting.map(([, s]): SpotShape => (phone ? 'narrow' : s.shape))
  const chosen = assignBanners(
    shapes,
    banners.filter((b) => !shown.has(b.id)),
  )
  waiting.forEach(([id], i) => {
    const banner = chosen[i]
    picks.set(id, banner ? { banner, shape: shapes[i] } : null)
  })
  listeners.forEach((l) => l())
}

/** Adds a spot; it gets its pick once the list is in. Returns the clean-up. */
export function registerSpot(
  id: string,
  el: HTMLElement,
  shape: SpotShape,
  locale: Locale,
): () => void {
  spots.set(id, { el, shape })
  current = locale
  if (!queued) {
    queued = true
    void load(current).then((banners) => {
      queued = false
      assign(banners)
    })
  }
  return () => {
    spots.delete(id)
    picks.delete(id)
  }
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const getPick = (id: string): SpotPick | null | undefined => picks.get(id)
