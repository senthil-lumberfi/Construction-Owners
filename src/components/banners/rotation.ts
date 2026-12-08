/**
 * Browser side of the banner rotation. Every banner spot on the page registers here;
 * the live banners are fetched once per source and site (cached endpoints) and each
 * waiting spot gets a weighted random pick, in page order, never repeating a banner on
 * the page (src/lib/banners.ts). On phones every spot is narrow. Site spots rotate the
 * site-wide Banners; the homepage spot rotates its own list, already chosen per shape
 * (Home banners, or the site-wide fallback). Each site has its own lists (banners
 * available in that country, in its locale's wording).
 */
import { assignBanners, isScheduled } from '@/lib/banners'
import { todayISO } from '@/lib/dates'
import type { Locale } from '@/lib/locales'
import type { Banner, HomeSpotBanners, SpotShape, SpotSource } from '@/lib/types'

export const bannersEndpoint = (locale: Locale) => `/api/banner-rotation/${locale}`
export const homeBannersEndpoint = (locale: Locale) => `/api/home-banner-rotation/${locale}`
const PHONE = '(max-width: 760px)'
/** Long-lived tabs fetch the list again after this long. */
const REFRESH_MS = 10 * 60_000

export interface SpotPick {
  banner: Banner
  /** The shape it was picked for (narrow on phones). */
  shape: SpotShape
}

/** What each source offers a spot: the same list for every shape (site), or per shape. */
type Lists = HomeSpotBanners
/** A list to fetch: one source on one site. */
type ListKey = `${SpotSource}|${Locale}`

interface Spot {
  el: HTMLElement
  shape: SpotShape
  source: SpotSource
  locale: Locale
}

const spots = new Map<string, Spot>()
/** Spot id → its pick (null: nothing left for it). No entry yet: still waiting. */
const picks = new Map<string, SpotPick | null>()
const listeners = new Set<() => void>()
const lists = new Map<ListKey, { at: number; list: Promise<Lists> }>()
let queued = false

const keyOf = (s: Pick<Spot, 'source' | 'locale'>): ListKey => `${s.source}|${s.locale}`
const asList = (v: unknown): Banner[] => (Array.isArray(v) ? (v as Banner[]) : [])

async function fetchLists(key: ListKey): Promise<Lists> {
  const [source, locale] = key.split('|') as [SpotSource, Locale]
  try {
    const r = await fetch(source === 'home' ? homeBannersEndpoint(locale) : bannersEndpoint(locale))
    const j = (r.ok ? await r.json() : {}) as Record<string, unknown>
    if (source === 'site') {
      const banners = asList(j.banners)
      return { wide: banners, narrow: banners }
    }
    // The cached list can outlive a banner's last day by up to an hour: stop it at
    // midnight (US Eastern) on the dot.
    const today = todayISO()
    const live = (v: unknown) => asList(v).filter((b) => isScheduled(b, today))
    return { wide: live(j.wide), narrow: live(j.narrow) }
  } catch {
    return { wide: [], narrow: [] }
  }
}

function load(key: ListKey): Promise<Lists> {
  const cached = lists.get(key)
  if (cached && Date.now() - cached.at <= REFRESH_MS) return cached.list
  const list = fetchLists(key)
  lists.set(key, { at: Date.now(), list })
  return list
}

const pageOrder = (a: HTMLElement, b: HTMLElement) =>
  a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1

function assign(all: Map<ListKey, Lists>) {
  const waiting = [...spots].filter(([id, s]) => !picks.has(id) && all.has(keyOf(s)))
  if (!waiting.length) return
  waiting.sort(([, a], [, b]) => pageOrder(a.el, b.el))
  const shown = new Set([...picks.values()].flatMap((p) => (p ? [p.banner.id] : [])))
  const phone = window.matchMedia(PHONE).matches
  for (const [key, lists] of all) {
    const group = waiting.filter(([, s]) => keyOf(s) === key)
    if (!group.length) continue
    const shapes = group.map(([, s]): SpotShape => (phone ? 'narrow' : s.shape))
    // Site lists are the same for every shape; a home list is already for one shape.
    const banners = phone ? lists.narrow : lists.wide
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

/** Adds a spot; it gets its pick once its list is in. Returns the clean-up. */
export function registerSpot(
  id: string,
  el: HTMLElement,
  shape: SpotShape,
  locale: Locale,
  source: SpotSource = 'site',
): () => void {
  spots.set(id, { el, shape, source, locale })
  if (!queued) {
    // Spots that register in the same task share one pass.
    queued = true
    queueMicrotask(() => {
      queued = false
      const keys = [...new Set([...spots.values()].map(keyOf))]
      void Promise.all(keys.map(async (k) => [k, await load(k)] as const)).then((loaded) =>
        assign(new Map(loaded)),
      )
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
