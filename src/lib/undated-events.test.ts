/** Run with `npm test`. Events with dates to be announced, no city, and several segments. */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { compareByDate, datesTba, isDated, whenText } from './dates.ts'
import { filterEvents, groupByMonth } from './filters.ts'
import { fullPlace, nameKey, place } from './format.ts'
import { EMPTY_GUIDE_FILTER, matchesGuideFilter } from './guides.ts'
import { buildIcs } from './ics.ts'
import type { City, Event, Region, Segment } from './types.ts'

const seg = (id: string, slug: string): Segment => ({
  id,
  label: slug,
  slug,
  description: '',
  color: '#6B7280',
  lightBackground: false,
  showOnHomepage: true,
  icon: 'general',
  sortOrder: 0,
  seo: null,
  available: true,
})
const ON: Region = {
  id: 'on',
  code: 'ON',
  name: 'Ontario',
  country: 'CA',
  slug: 'ontario',
  seo: null,
  available: true,
}
const NV: Region = {
  id: 'nv',
  code: 'NV',
  name: 'Nevada',
  country: 'US',
  slug: 'nevada',
  seo: null,
  available: true,
}
const vegas: City = {
  id: 'lv',
  name: 'Las Vegas',
  slug: 'las-vegas',
  region: NV,
  tip: null,
  seo: null,
  available: true,
}
const roofing = seg('1', 'roofing')
const general = seg('2', 'general')

const ev = (over: Partial<Event>): Event =>
  ({
    id: over.name ?? 'x',
    name: 'Event',
    slug: 'event',
    startDate: null,
    endDate: null,
    timingNote: null,
    datesConfirmed: true,
    status: 'scheduled',
    city: null,
    region: null,
    venue: null,
    segment: roofing,
    segments: [roofing],
    tradeFocus: '',
    format: '',
    audience: '',
    exhibitFloor: '',
    laborModel: '',
    organizer: '',
    expectedAttendance: null,
    websiteUrl: null,
    coverageUrl: null,
    partnerType: 'none',
    about: '',
    image: null,
    hubBlurb: null,
    news: [],
    videos: [],
    gallery: [],
    notifyAttendees: true,
    featured: false,
    featuredOrder: null,
    guidePdf: null,
    seo: null,
    updatedAt: '',
    ...over,
  }) as Event

const dated = ev({
  name: 'Dated',
  slug: 'dated',
  startDate: '2027-03-02',
  endDate: '2027-03-04',
  city: vegas,
  region: NV,
})
const early = ev({
  name: 'Early',
  slug: 'early',
  startDate: '2027-01-10',
  endDate: '2027-01-10',
  city: vegas,
  region: NV,
})
const tbaB = ev({ name: 'B undated', slug: 'b', timingNote: 'Spring 2027', region: ON })
const tbaA = ev({ name: 'A undated', slug: 'a', segment: general, segments: [general, roofing] })

test('undated events sort after dated ones, by name', () => {
  const sorted = [tbaB, dated, tbaA, early].sort(compareByDate).map((e) => e.name)
  assert.deepEqual(sorted, ['Early', 'Dated', 'A undated', 'B undated'])
})

test('isDated needs both dates', () => {
  assert.equal(isDated(dated), true)
  assert.equal(isDated(tbaA), false)
  assert.equal(isDated({ startDate: '2027-01-01', endDate: null }), false)
})

test('“Dates to be announced” plus the timing note', () => {
  assert.equal(datesTba(tbaA), 'Dates to be announced')
  assert.equal(whenText(tbaB), 'Dates to be announced (Spring 2027)')
  assert.equal(whenText(dated), 'Mar 2–4')
})

test('month groups: undated last, in their own group', () => {
  const groups = groupByMonth([tbaA, dated, early])
  assert.deepEqual(
    groups.map((g) => [g.month, g.events.map((e) => e.name)]),
    [
      [0, ['Early']],
      [2, ['Dated']],
      [null, ['A undated']],
    ],
  )
})

test('month filter leaves undated events out; segment filter matches any segment', () => {
  assert.deepEqual(
    filterEvents([tbaA, dated], { month: 'march' }).map((e) => e.name),
    ['Dated'],
  )
  assert.deepEqual(
    filterEvents([tbaA, dated], { segment: 'roofing' }).map((e) => e.name),
    ['A undated', 'Dated'],
  )
  assert.deepEqual(
    filterEvents([tbaA, dated], { segment: 'general' }).map((e) => e.name),
    ['A undated'],
  )
})

test('place: city, else the province, else “to be announced”', () => {
  assert.equal(place(dated), 'Las Vegas, NV')
  assert.equal(place(tbaB), 'Ontario, Canada')
  assert.equal(place(tbaA), 'Location to be announced')
  assert.equal(fullPlace({ ...tbaA, venue: 'Hall A' }), 'Hall A')
})

test('guides: any segment matches; no state means no country', () => {
  const f = { ...EMPTY_GUIDE_FILTER, segments: ['1'] }
  assert.equal(matchesGuideFilter(tbaA, f), true)
  assert.equal(matchesGuideFilter(tbaA, { ...EMPTY_GUIDE_FILTER, countries: ['US'] }), false)
  assert.equal(matchesGuideFilter(tbaB, { ...EMPTY_GUIDE_FILTER, countries: ['CA'] }), true)
})

test('.ics leaves undated events out', () => {
  const ics = buildIcs([dated, tbaA])
  assert.equal((ics.match(/BEGIN:VEVENT/g) ?? []).length, 1)
  assert.match(ics, /DTSTART;VALUE=DATE:20270302/)
})

test('nameKey: capitals, accents, spacing and & vs and', () => {
  assert.equal(nameKey('Paving & Other Site Trades'), nameKey('paving and other  site trades'))
  assert.equal(nameKey('Montréal'), nameKey('Montreal'))
  assert.equal(nameKey('Interior Finishes - Flooring'), nameKey('Interior Finishes – Flooring'))
  assert.notEqual(nameKey('General'), nameKey('General contracting'))
})
