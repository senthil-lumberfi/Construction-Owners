/**
 * Browser side of the banner rotation. Every banner spot on the page registers here;
 * the live banners are fetched once (cached endpoint) and each waiting spot gets a
 * weighted random pick, in page order, never repeating a banner on the page
 * (src/lib/banners.ts). On phones every spot is narrow.
 *
 * A spot can instead carry a fixed banner (the homepage's custom banner): it shows that
 * one while it is inside its dates, checked here against today in US Eastern time so it
 * stops on the dot at midnight even on a cached page. Past its dates it rotates like any
 * other spot when its fallback is on, else it stays empty.
 */
import { assignBanners, fitsSpot, isScheduled } from '@/lib/banners'
import { todayISO } from '@/lib/dates'
import type { Banner, FixedBanner, SpotShape } from '@/lib/types'

export const BANNERS_ENDPOINT = '/api/banner-rotation'
const PHONE = '(max-width: 760px)'
/** Long-lived tabs fetch the list again after this long. */
const REFRESH_MS = 10 * 60_000

/** What a spot shows: the banner, and the shape it was picked for. */
export interface SpotPick {
  banner: Banner
  shape: SpotShape
}

const spots = new Map<string, { el: HTMLElement; shape: SpotShape; fixed?: FixedBanner }>()
/** Spot id → its pick (null: nothing left for it). No entry yet: still waiting. */
const picks = new Map<string, SpotPick | null>()
const listeners = new Set<() => void>()
let list: Promise<Banner[]> | null = null
let loadedAt = 0
let queued = false

function load(): Promise<Banner[]> {
  if (!list || Date.now() - loadedAt > REFRESH_MS) {
    loadedAt = Date.now()
    list = fetch(BANNERS_ENDPOINT)
      .then((r) => (r.ok ? (r.json() as Promise<{ banners?: Banner[] }>) : {}))
      .then((j) => ('banners' in j && Array.isArray(j.banners) ? j.banners : []))
      .catch(() => [])
  }
  return list
}

const pageOrder = (a: HTMLElement, b: HTMLElement) =>
  a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1

/**
 * Settles a spot with a fixed banner when it can be, without the list: inside its dates
 * it shows the banner if it fits (else nothing); past them, nothing unless its fallback
 * is on. Returns false when the spot should rotate instead.
 */
function settleFixed(id: string, shape: SpotShape, fixed: FixedBanner): boolean {
  const live = isScheduled(fixed.banner, todayISO())
  if (!live && fixed.fallback) return false
  const device: SpotShape = window.matchMedia(PHONE).matches ? 'narrow' : shape
  const banner = live && fitsSpot(fixed.banner, device) ? fixed.banner : null
  picks.set(id, banner ? { banner, shape: device } : null)
  return true
}

function assign(banners: Banner[]) {
  const waiting = [...spots].filter(([id]) => !picks.has(id))
  if (!waiting.length) return
  waiting.sort(([, a], [, b]) => pageOrder(a.el, b.el))
  const rotating = waiting.filter(([id, s]) => !s.fixed || !settleFixed(id, s.shape, s.fixed))
  const shown = new Set([...picks.values()].flatMap((p) => (p ? [p.banner.id] : [])))
  const phone = window.matchMedia(PHONE).matches
  const shapes = rotating.map(([, s]): SpotShape => (phone ? 'narrow' : s.shape))
  const chosen = assignBanners(
    shapes,
    banners.filter((b) => !shown.has(b.id)),
  )
  rotating.forEach(([id], i) => {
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
  fixed?: FixedBanner,
): () => void {
  spots.set(id, { el, shape, fixed })
  const cleanup = () => {
    spots.delete(id)
    picks.delete(id)
  }
  // A fixed banner that needs no list shows straight away.
  if (fixed && settleFixed(id, shape, fixed)) {
    queueMicrotask(() => listeners.forEach((l) => l()))
    return cleanup
  }
  if (!queued) {
    queued = true
    void load().then((banners) => {
      queued = false
      assign(banners)
    })
  }
  return cleanup
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const getPick = (id: string): SpotPick | null | undefined => picks.get(id)
