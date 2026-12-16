/**
 * Home and footer settings from design/reference-ui.html (`renderHome`, `FOOT_CITIES`). Hash routes are mapped to the real routes (spec §4a).
 * Becomes the `home-settings` global and `cities.tip` in Phase 2.
 */

export const HERO_EVENT = 'world-of-concrete'
export const HERO_BADGE = 'Most anticipated'

export const QUICK_LINKS: { label: string; path: string }[] = [
  { label: 'General Contracting', path: '/segments/general-contracting' },
  { label: 'Data Center Work', path: '/events?q=data%20center' },
  { label: 'Las Vegas', path: '/cities/las-vegas' },
  { label: 'Trade Shows', path: '/calendar' },
  { label: 'See Full Calendar', path: '/calendar' },
]

/** Footer cities (HTML `FOOT_CITIES`, plus the other host cities); the footer shows the first 9. */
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
