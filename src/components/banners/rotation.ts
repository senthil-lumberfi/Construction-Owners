/**
 * Browser side of the banner rotation. Every banner spot on the page registers here;
 * the live banners are fetched once per site (cached endpoints: banners available in
 * that country, in its locale's wording) and each waiting spot gets a weighted random
 * pick, in page order, never repeating a banner on the page (src/lib/banners.ts). On
 * phones every spot is narrow.
 *
 * A spot can instead carry a fixed banner (the homepage's custom banner): it shows that
 * one while it is inside its dates, checked here against today in US Eastern time so it
 * stops on the dot at midnight even on a cached page. Past its dates it rotates like any
 * other spot when its fallback is on, else it stays empty.
 */
import { assignBanners, fitsSpot, isScheduled } from '@/lib/banners'
import { todayISO } from '@/lib/dates'
import type { Locale } from '@/lib/locales'
import type { Banner, FixedBanner, SpotShape } from '@/lib/types'

export const bannersEndpoint = (locale: Locale) => `/api/banner-rotation/${locale}`
const PHONE = '(max-width: 760px)'
/** Long-lived tabs fetch the list again after this long. */
const REFRESH_MS = 10 * 60_000

export interface SpotPick {
  banner: Banner
  /** The shape it was picked for (narrow on phones). */
  shape: SpotShape
}

interface Spot {
  el: HTMLElement
  shape: SpotShape
  locale: Locale
  fixed?: FixedBanner
}

const spots = new Map<string, Spot>()
/** Spot id → its pick (null: nothing left for it). No entry yet: still waiting. */
const picks = new Map<string, SpotPick | null>()
const listeners = new Set<() => void>()
const lists = new Map<Locale, { at: number; list: Promise<Banner[]> }>()
let queued = false

function load(locale: Locale): Promise<Banner[]> {
  const cached = lists.get(locale)
  if (cached && Date.now() - cached.at <= REFRESH_MS) return cached.list
  const list = fetch(bannersEndpoint(locale))
    .then((r) => (r.ok ? (r.json() as Promise<{ banners?: Banner[] }>) : {}))
    .then((j) => ('banners' in j && Array.isArray(j.banners) ? j.banners : []))
    .catch((): Banner[] => [])
  lists.set(locale, { at: Date.now(), list })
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

function assign(all: Map<Locale, Banner[]>) {
  const waiting = [...spots].filter(([id, s]) => !picks.has(id) && all.has(s.locale))
  if (!waiting.length) return
  waiting.sort(([, a], [, b]) => pageOrder(a.el, b.el))
  const rotating = waiting.filter(([id, s]) => !s.fixed || !settleFixed(id, s.shape, s.fixed))
  const shown = new Set([...picks.values()].flatMap((p) => (p ? [p.banner.id] : [])))
  const phone = window.matchMedia(PHONE).matches
  for (const [locale, banners] of all) {
    const group = rotating.filter(([, s]) => s.locale === locale)
    if (!group.length) continue
    const shapes = group.map(([, s]): SpotShape => (phone ? 'narrow' : s.shape))
    const chosen = assignBanners(
      shapes,
      banners.filter((b) => !shown.has(b.id)),
    )
    group.forEach(([id], i) => {
      const banner = chosen[i]
      if (banner) shown.add(banner.id)
      picks.set(id, banner ? { banner, shape: shapes[i] } : null)
    })
  }
  listeners.forEach((l) => l())
}

/** Adds a spot; it gets its pick once its site's list is in. Returns the clean-up. */
export function registerSpot(
  id: string,
  el: HTMLElement,
  shape: SpotShape,
  locale: Locale,
  fixed?: FixedBanner,
): () => void {
  spots.set(id, { el, shape, locale, fixed })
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
    // Spots that register in the same task share one pass.
    queued = true
    queueMicrotask(() => {
      queued = false
      const waiting = [...spots].filter(([i]) => !picks.has(i))
      const locales = [...new Set(waiting.map(([, s]) => s.locale))]
      void Promise.all(locales.map(async (l) => [l, await load(l)] as const)).then((loaded) =>
        assign(new Map(loaded)),
      )
    })
  }
  return cleanup
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const getPick = (id: string): SpotPick | null | undefined => picks.get(id)
