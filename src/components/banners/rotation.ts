/**
 * Browser side of the banner rotation. Every banner spot on the page registers here;
 * the live banners are fetched once per source (cached endpoints) and each waiting
 * spot gets a weighted random pick, in page order, never repeating a banner on the
 * page (src/lib/banners.ts). On phones every spot is narrow. Site spots rotate the
 * site-wide Banners; the homepage spot rotates its own list, already chosen per shape
 * (Home banners, or the site-wide fallback).
 */
import { assignBanners, isScheduled } from '@/lib/banners'
import { todayISO } from '@/lib/dates'
import type { Banner, HomeSpotBanners, SpotShape, SpotSource } from '@/lib/types'

export const BANNERS_ENDPOINT = '/api/banner-rotation'
export const HOME_BANNERS_ENDPOINT = '/api/home-banner-rotation'
const PHONE = '(max-width: 760px)'
/** Long-lived tabs fetch the list again after this long. */
const REFRESH_MS = 10 * 60_000

/** What a spot shows: the banner, and the shape it was picked for. */
export interface SpotPick {
  banner: Banner
  shape: SpotShape
}

/** What each source offers a spot: the same list for every shape (site), or per shape. */
type Lists = HomeSpotBanners

const spots = new Map<string, { el: HTMLElement; shape: SpotShape; source: SpotSource }>()
/** Spot id → its pick (null: nothing left for it). No entry yet: still waiting. */
const picks = new Map<string, SpotPick | null>()
const listeners = new Set<() => void>()
const lists = new Map<SpotSource, { at: number; list: Promise<Lists> }>()
let queued = false

const asList = (v: unknown): Banner[] => (Array.isArray(v) ? (v as Banner[]) : [])

async function fetchLists(source: SpotSource): Promise<Lists> {
  try {
    const r = await fetch(source === 'home' ? HOME_BANNERS_ENDPOINT : BANNERS_ENDPOINT)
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

function load(source: SpotSource): Promise<Lists> {
  const cached = lists.get(source)
  if (cached && Date.now() - cached.at <= REFRESH_MS) return cached.list
  const list = fetchLists(source)
  lists.set(source, { at: Date.now(), list })
  return list
}

const pageOrder = (a: HTMLElement, b: HTMLElement) =>
  a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1

function assign(all: Map<SpotSource, Lists>) {
  const waiting = [...spots].filter(([id, s]) => !picks.has(id) && all.has(s.source))
  if (!waiting.length) return
  waiting.sort(([, a], [, b]) => pageOrder(a.el, b.el))
  const shown = new Set([...picks.values()].flatMap((p) => (p ? [p.banner.id] : [])))
  const phone = window.matchMedia(PHONE).matches
  for (const [source, lists] of all) {
    const group = waiting.filter(([, s]) => s.source === source)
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
  source: SpotSource = 'site',
): () => void {
  spots.set(id, { el, shape, source })
  if (!queued) {
    // Spots that register in the same task share one pass.
    queued = true
    queueMicrotask(() => {
      queued = false
      const sources = [...new Set([...spots.values()].map((s) => s.source))]
      void Promise.all(sources.map(async (s) => [s, await load(s)] as const)).then((loaded) =>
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
