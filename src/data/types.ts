/**
 * Types for the raw data constants copied from design/reference-ui.html.
 * These keep the reference's short field names on purpose so the files under
 * src/data stay a faithful copy; `normalize.ts` maps them to the Payload shapes
 * (spec §5 mapping table), and the Phase 2 seed reuses that mapping.
 */
import type { SegmentIconKey } from '@/components/icons'

export type SegmentKey = SegmentIconKey
export type CountryCode = 'US' | 'CA'

/** `EVENTS[]` in the reference. */
export interface ReferenceEvent {
  /** → events.slug */
  id: string
  /** name */
  n: string
  /** startDate, YYYY-MM-DD */
  s: string
  /** endDate, YYYY-MM-DD */
  e: string
  city: string
  /** region code, e.g. NV, ON */
  reg: string
  ctry: CountryCode
  /** venue; equals "City, ST" when unknown */
  venue: string
  /** organizer */
  org: string
  /** expectedAttendance: the organizer's figure (not in the reference data) */
  att?: string
  /** segment key */
  g: SegmentKey
  /** tradeFocus */
  seg: string
  /** format */
  fmt: string
  /** audience ("Who you'll meet") */
  aud: string
  /** exhibitFloor */
  expo: string
  /** laborModel */
  labor: string
  /** c = confirmed, v = dates to confirm */
  st: 'c' | 'v'
  url: string
  /** media partner type */
  co?: 'partner' | 'coverage'
  about: string
}

/** `FEATURED[id]` in the reference (media partner hub content). */
export interface ReferenceFeatured {
  blurb: string
  news: { d: string; tag: string; t: string; x: string; url: string }[]
  floor: { t: string; who: string; dur: string; embed: string; thumb: string }[]
  gallery: { cap: string; size: '' | 'w' | 't'; src: string }[]
}

/** `GROUPS[key]` plus the CSS segment color. */
export interface ReferenceSegment {
  key: SegmentKey
  label: string
  desc: string
  color: string
  light?: boolean
}

/** Guide filter (live `filter` functions as data; becomes the guide's Filter group). */
export interface ReferenceGuideFilter {
  segments?: SegmentKey[]
  countries?: CountryCode[]
  /** `{country}-{code}` keys */
  regions?: string[]
  /** union = union but not merit shop; merit-shop = mentions merit shop */
  labor?: 'union' | 'merit-shop'
  /** Case-insensitive substring of the format */
  formatContains?: string
  /** Exhibit floor mentions "large" or "exhibitors" */
  largeExpoOnly?: boolean
}

/** `GUIDES[key]` in the reference. Pinned events override the filter. */
export interface ReferenceGuide {
  key: string
  title: string
  link: string
  tag: string
  intro: string
  pinned?: { id: string; why?: string }[]
  filter?: ReferenceGuideFilter
}
