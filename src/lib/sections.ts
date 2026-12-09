/**
 * Optional page sections with per-country "Show on" switches (src/collections/localize
 * showOnGroup). Client-safe.
 */
export const EVENT_SECTIONS = [
  'hubTiles',
  'news',
  'videos',
  'gallery',
  'banner',
  'related',
] as const
export const HOME_SECTIONS = [
  'featured',
  'top10',
  'segments',
  'upcoming',
  'banner',
  'states',
  'months',
] as const
export const SITE_SECTIONS = [
  'segmentIntro',
  'stateIntro',
  'cityIntro',
  'monthIntro',
  'guideIntro',
  'footerGuides',
  'footerSegments',
  'footerStates',
  'footerCities',
] as const

export type EventSection = (typeof EVENT_SECTIONS)[number]
export type HomeSection = (typeof HOME_SECTIONS)[number]
export type SiteSection = (typeof SITE_SECTIONS)[number]

/** Every section shown (fresh database, reference data). */
export const allShown = <K extends string>(keys: readonly K[]): Record<K, boolean> =>
  Object.fromEntries(keys.map((k) => [k, true])) as Record<K, boolean>
