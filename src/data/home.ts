/**
 * Home and footer settings from design/reference-ui.html (`renderHome`, `CITY_TIPS`,
 * `FOOT_CITIES`, `FOOT_STATES`). Hash routes are mapped to the real routes (spec §4a).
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

export const CITY_TIPS: Record<string, string> = {
  'Las Vegas': 'Book hotels early: room blocks near the big venues fill first.',
}

export const FOOT_CITIES = [
  'Las Vegas',
  'Orlando',
  'New Orleans',
  'San Antonio',
  'Chicago',
  'Indianapolis',
  'Fort Worth',
  'Grapevine',
  'Phoenix',
]

/** `{country}-{code}` keys, as in the reference. */
export const FOOT_STATES = [
  'US-NV',
  'US-TX',
  'US-FL',
  'CA-ON',
  'US-LA',
  'US-CA',
  'US-IL',
  'CA-BC',
  'US-IN',
]
