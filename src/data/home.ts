/**
 * Home and footer settings from design/reference-live.html (`renderHome`, `CITY_GUIDES`). Hash routes are mapped to the real routes (spec §4a).
 * Becomes the `home-settings` global and `cities.tip` in Phase 2.
 */

export const HERO_EVENT = 'world-of-concrete'
export const HERO_BADGE = 'Most anticipated'

export const QUICK_LINKS: { label: string; path: string }[] = [
  { label: 'Data center work', path: '/guides/data-center-contractors' },
  { label: 'Las Vegas', path: '/cities/las-vegas' },
  { label: 'Union contractors', path: '/guides/union-contractors' },
  { label: 'Canada', path: '/guides/canada' },
  { label: 'See the full calendar', path: '/calendar' },
]

/**
 * Live city landings give every city the same travel tip. Phase 2: `cities.tip` is a
 * per-city Payload field whose default value is this text (seeded onto every city).
 */
export const CITY_TIP = 'Book hotels early: room blocks near the big venues fill first.'

/** Live `CITY_GUIDES`: cities with linked guide pages; the footer shows the first 9. */
export const CITY_GUIDES = [
  'Las Vegas',
  'Orlando',
  'New Orleans',
  'San Antonio',
  'Chicago',
  'Indianapolis',
  'Fort Worth',
  'Grapevine',
  'Phoenix',
  'Vancouver',
  'Mississauga',
]
