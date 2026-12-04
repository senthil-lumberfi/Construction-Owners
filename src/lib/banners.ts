/**
 * Which banner goes in a slot. Pure (no React, no Payload) so it can be unit-tested.
 *
 * A banner fits a slot when it's inside its date window and:
 * - its position is the slot's position (or "Design default" and the slot is the
 *   design's spot for that page type), and
 * - it targets the page: if specific items are picked, only those items' own pages
 *   (an event's page, a segment's page…); otherwise every page of a ticked type.
 * Several fits: highest priority wins, then the newest. Or one at random.
 */
import type { Banner, BannerContext, BannerPage, BannerPosition, BannerTargets } from './types.ts'

export const BANNER_PAGES: { value: BannerPage; label: string }[] = [
  { value: 'home', label: 'Home' },
  { value: 'events', label: 'All events' },
  { value: 'event', label: 'Event pages' },
  { value: 'segment', label: 'Segment pages' },
  { value: 'state', label: 'State pages' },
  { value: 'city', label: 'City pages' },
  { value: 'month', label: 'Month pages' },
  { value: 'guide', label: 'Guide pages' },
  { value: 'calendar', label: 'Calendar' },
  { value: 'my-events', label: 'My events' },
]

export const BANNER_POSITIONS: { value: Banner['position']; label: string }[] = [
  { value: 'default', label: 'Design default' },
  { value: 'below-hero', label: 'Below hero' },
  { value: 'mid-page', label: 'Mid-page (between sections)' },
  { value: 'above-footer', label: 'Above footer' },
  { value: 'event-sidebar', label: 'Event sidebar (event pages only)' },
]

/** Where the design puts the ad on each page type ("Design default"). */
export const DEFAULT_POSITION: Record<BannerPage, BannerPosition> = {
  home: 'mid-page',
  events: 'above-footer',
  event: 'event-sidebar',
  segment: 'above-footer',
  state: 'above-footer',
  city: 'above-footer',
  month: 'above-footer',
  guide: 'above-footer',
  calendar: 'above-footer',
  'my-events': 'above-footer',
}

/** Specific-item lists and the page each one targets. */
const TARGETS: [keyof BannerTargets, BannerPage, keyof BannerContext][] = [
  ['events', 'event', 'eventId'],
  ['segments', 'segment', 'segmentId'],
  ['states', 'state', 'stateId'],
  ['cities', 'city', 'cityId'],
  ['guides', 'guide', 'guideId'],
]

export const hasTargets = (t: BannerTargets) => TARGETS.some(([k]) => t[k].length > 0)

/** Inside the start/end window (YYYY-MM-DD, both days included). */
export function isScheduled(b: Pick<Banner, 'startDate' | 'endDate'>, today: string): boolean {
  return (!b.startDate || b.startDate <= today) && (!b.endDate || b.endDate >= today)
}

export function targetsPage(b: Banner, page: BannerPage, ctx: BannerContext = {}): boolean {
  if (!hasTargets(b.targets)) return b.pages.includes(page)
  return TARGETS.some(([k, p, c]) => p === page && ctx[c] != null && b.targets[k].includes(ctx[c]))
}

export function fitsPosition(b: Banner, page: BannerPage, position: BannerPosition): boolean {
  return b.position === 'default' ? DEFAULT_POSITION[page] === position : b.position === position
}

export function matchesSlot(
  b: Banner,
  page: BannerPage,
  position: BannerPosition,
  ctx: BannerContext,
  today: string,
): boolean {
  return (
    b.active &&
    isScheduled(b, today) &&
    fitsPosition(b, page, position) &&
    targetsPage(b, page, ctx)
  )
}

export type BannerRotation = 'priority' | 'random'

export function pickBanner(
  banners: Banner[],
  slot: { page: BannerPage; position: BannerPosition; context?: BannerContext },
  opts: { today: string; rotation?: BannerRotation; random?: () => number },
): Banner | null {
  const fits = banners.filter((b) =>
    matchesSlot(b, slot.page, slot.position, slot.context ?? {}, opts.today),
  )
  if (!fits.length) return null
  if (opts.rotation === 'random') {
    return fits[Math.floor((opts.random ?? Math.random)() * fits.length)] ?? fits[0]
  }
  return [...fits].sort(
    (a, b) => b.priority - a.priority || b.createdAt.localeCompare(a.createdAt),
  )[0]
}
