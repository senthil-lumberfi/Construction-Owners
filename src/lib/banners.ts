/**
 * Banner rotation. Pure (no React, no Payload) so it can be unit-tested; the browser
 * runs it on every page load (src/components/banners/rotation.ts).
 *
 * Every live banner (active and inside its dates) can show in every spot. Each spot
 * gets a weighted random pick: weight 2 shows about twice as often as weight 1. One
 * page never shows the same banner twice; spots left over when banners run out stay
 * empty. Narrow spots (event sidebar, phones) need a text ad or a sidebar image.
 */
import type { Banner, HomepageBanner, HomepageSpot, SpotShape } from './types.ts'

export const MIN_WEIGHT = 1
export const MAX_WEIGHT = 5

/** Inside the start/end window (YYYY-MM-DD, both days included). */
export function isScheduled(b: Pick<Banner, 'startDate' | 'endDate'>, today: string): boolean {
  return (!b.startDate || b.startDate <= today) && (!b.endDate || b.endDate >= today)
}

/** Text ads fit everywhere; image banners need the sidebar image for narrow spots. */
export function fitsSpot(b: Banner, shape: SpotShape): boolean {
  return b.kind === 'text' || shape === 'wide' || b.sidebarImage !== null
}

/**
 * What the homepage banner spot shows today (Home settings → Homepage banner): nothing,
 * the site-wide rotation, or the custom banner while inside its dates. Outside them,
 * nothing, or the site-wide rotation when the fallback is ticked.
 */
export function homepageSpot(hb: HomepageBanner, today: string): HomepageSpot {
  if (hb.mode === 'site') return { show: 'site' }
  if (hb.mode === 'hidden' || !hb.banner) return { show: 'nothing' }
  if (!isScheduled(hb.banner, today)) {
    return hb.fallbackOutsideDates ? { show: 'site' } : { show: 'nothing' }
  }
  return {
    show: 'custom',
    fixed: { banner: hb.banner, fallback: hb.fallbackOutsideDates },
    phone: fitsSpot(hb.banner, 'narrow'),
  }
}

/** Weight as entered, kept to 1–5 (whole numbers). */
export function clampWeight(w: number | null | undefined): number {
  if (typeof w !== 'number' || !Number.isFinite(w)) return MIN_WEIGHT
  return Math.min(MAX_WEIGHT, Math.max(MIN_WEIGHT, Math.round(w)))
}

/** One item, with a chance proportional to its weight. Null when the list is empty. */
export function pickWeighted<T extends { weight: number }>(
  items: readonly T[],
  random: () => number = Math.random,
): T | null {
  const total = items.reduce((sum, i) => sum + i.weight, 0)
  if (!items.length || total <= 0) return null
  let r = random() * total
  for (const item of items) {
    r -= item.weight
    if (r < 0) return item
  }
  return items[items.length - 1]
}

/**
 * A banner (or null) for each spot, in the same order. No banner is used twice.
 * Narrow spots pick first, so a wide spot doesn't take the only banner that fits the
 * sidebar.
 */
export function assignBanners(
  spots: readonly SpotShape[],
  banners: readonly Banner[],
  random: () => number = Math.random,
): (Banner | null)[] {
  const out: (Banner | null)[] = spots.map(() => null)
  const used = new Set<string>()
  const order = spots
    .map((shape, i) => ({ shape, i }))
    .sort((a, b) => Number(b.shape === 'narrow') - Number(a.shape === 'narrow'))
  for (const { shape, i } of order) {
    const pick = pickWeighted(
      banners.filter((b) => !used.has(b.id) && fitsSpot(b, shape)),
      random,
    )
    if (pick) used.add(pick.id)
    out[i] = pick
  }
  return out
}
