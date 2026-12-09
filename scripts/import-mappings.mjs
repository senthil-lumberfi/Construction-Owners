/**
 * Mappings for scripts/import-events.mjs, decided with the client (2026-12-09).
 * Edit here for future imports. Names are compared with nameKey() (capitals, accents,
 * spacing and punctuation ignored, "&" = "and"), so write them as they read.
 */

/** File segment → existing segment label. Anything not listed becomes a new segment (neutral colour, not on the homepage). */
export const SEGMENT_MAP = {
  General: 'General contracting',
  'Commercial, Institutional & Data-Centre Shell GC': 'General contracting',
  'Industrial & Manufacturing Plant GC': 'General contracting',

  'Structural Concrete': 'Concrete & masonry',
  Masonry: 'Concrete & masonry',
  'Other Foundation & Exterior Work': 'Concrete & masonry',

  Roofing: 'Roofing & exteriors',
  'Siding & Exterior Cladding': 'Roofing & exteriors',
  'Glazing & Curtain Wall': 'Roofing & exteriors',
  'Garage & Overhead Doors': 'Roofing & exteriors',

  'Mechanical, HVAC & Plumbing': 'Mechanical & plumbing',

  'Electrical & High-Voltage': 'Electrical & energy',
  'Power, Transmission & Substation': 'Electrical & energy',
  'Security Systems & Low-Voltage Integration': 'Electrical & energy',

  'Fire Protection & Life Safety': 'Fire protection',

  'Interior Finishes - Flooring, Tile & Carpentry': 'Interiors & finishes',
  'Drywall, Insulation & Acoustical': 'Interiors & finishes',
  'Framing & Rough Carpentry': 'Interiors & finishes',
  'Painting & Industrial Coatings': 'Interiors & finishes',

  'Site Development, Earthwork & Demolition': 'Civil & site work',
  'Highway, Street & Bridge': 'Civil & site work',
  'Paving & Other Site Trades': 'Civil & site work',
  'Landscaping & Site Restoration': 'Civil & site work',
  'Land Development & Subdivision': 'Civil & site work',
  'Aggregate & Dump Trucking': 'Civil & site work',
  'Tunnel, Marine & Other Heavy Civil': 'Civil & site work',
  'Traffic Control & Work-Zone Safety': 'Civil & site work',
  'Fencing, Perimeter & Site Security': 'Civil & site work',
  'Crane, Rigging & Scaffolding': 'Civil & site work',
  'Agriculture & Farm Labour': 'Civil & site work',

  // Genuinely new (created as new segments): Consultants; Water, Sewer & Underground Utilities;
  // Telecom, Fiber & Broadband; Railroad Construction; Oil, Gas & Pipeline; Environmental
  // Abatement & Remediation; Residential Building & Remodeling; Structural Steel, Rebar &
  // Field Welding (Metal Fabrication goes there too).
  'Metal Fabrication (shop)': 'Structural Steel, Rebar & Field Welding',
}

/** The short list of event types. */
export const EVENT_TYPES = [
  'Conference',
  'Conference + expo',
  'Trade show',
  'Convention',
  'Convention + expo',
  'Technical conference',
  'Leadership summit',
  'User conference',
  'Consumer home show',
  'Networking / meeting',
  'Training / seminar',
]

/** Variants the rules below would get wrong (after brackets are stripped). */
export const EVENT_TYPE_OVERRIDES = {
  'Technical CE conference + expo': 'Technical conference',
  'Awareness week + local events': 'Networking / meeting',
}

/**
 * Ordered rules on the variant (lower case, bracketed notes removed): the first match wins.
 * `null` from eventTypeFor means no rule matched (reported as a warning, left empty).
 */
const RULES = [
  [/consumer|home show/, 'Consumer home show'],
  [/\buser\b|partner|roadshow|software/, 'User conference'],
  [
    /convention|agm/,
    (s) =>
      /expo|trade show|exhibit|product show|exhibition|demo/.test(s)
        ? 'Convention + expo'
        : 'Convention',
  ],
  [/training|seminar|workshop|education week|awareness week|\bce\b/, 'Training / seminar'],
  [
    /technical|engineering|science|geotechnical|hydrogeology|code conference|research/,
    'Technical conference',
  ],
  [/leadership|summit|executive|forum|advocacy|legislative|government/, 'Leadership summit'],
  [/networking|meeting|committee|chapter|golf|fundraiser|gala/, 'Networking / meeting'],
  [
    /conference|symposium|congress/,
    (s) =>
      /expo|trade show|exhibit|showcase|exhibition|demo|show\b/.test(s)
        ? 'Conference + expo'
        : 'Conference',
  ],
  [/trade show|expo|exhibition|show|demo/, 'Trade show'],
]

/** Strip bracketed notes such as "(6,000+)" or "(co-located with WOC)". */
export const stripBrackets = (s) =>
  s
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim()

export function eventTypeFor(variant, nameKey) {
  const s = stripBrackets(variant)
  const override = Object.entries(EVENT_TYPE_OVERRIDES).find(([k]) => nameKey(k) === nameKey(s))
  if (override) return override[1]
  if (EVENT_TYPES.some((t) => nameKey(t) === nameKey(s)))
    return EVENT_TYPES.find((t) => nameKey(t) === nameKey(s))
  const low = s.toLowerCase()
  for (const [re, to] of RULES) if (re.test(low)) return typeof to === 'function' ? to(low) : to
  return null
}

/**
 * Existing events the file names differently (same event): file name → existing event slug.
 * The NRMCA Annual Convention is a different event from MCAA27, so it isn't listed.
 */
export const EVENT_ALIASES = {
  'Mason Contractors Association of America (MCAA) Annual Convention + SPEC MIX BRICKLAYER 500':
    'mcaa-mason-convention',
  'Canadian Roofing Expo (formerly ROOFTech)': 'canadian-roofing-expo',
  'World of Concrete (education from Jan 18)': 'world-of-concrete',
  "NAHB International Builders' Show (IBS) + KBIS": 'nahb-ibs',
  'TISE – The International Surface Event (Surfaces)': 'tise',
  'International Roofing Expo (with NRCA)': 'international-roofing-expo',
  'WWETT Show (expo Feb 23–25)': 'wwett',
  'FENCETECH 2027 (exhibits Mar 3–5)': 'fencetech',
  'MCAA Annual Convention (MCAA27)': 'mcaa27',
  'NFSA Annual Seminar & North American Fire Sprinkler Expo': 'nfsa-seminar',
  'FRSA Convention & Florida Roofing & Sheet Metal Expo': 'frsa-convention',
  'NECA 2027 Convention & Show': 'neca-convention',
  'Construction Financial Management Conference (AGC)': 'agc-cfma-financial',
}

/** New events whose name and start date look like an existing event, but are a different event: no "possible duplicate" flag. */
export const KEEP_SEPARATE = {
  'NRMCA Annual Convention': ['mcaa27'],
}

/** City cells that name more than one place or an area: → the city to use. */
export const CITY_ALIASES = {
  'Dallas / Fort Worth': 'Dallas',
}

/** States and territories to add when the file uses them (created on apply). */
export const EXTRA_REGIONS = [{ name: 'Puerto Rico', code: 'PR', country: 'US' }]

/** State cells that mean "somewhere in the country": left empty. */
export const REGION_PLACEHOLDERS = ['US', 'USA', 'Canada']
