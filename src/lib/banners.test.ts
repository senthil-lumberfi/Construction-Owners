/** Run with `npm test` (Node's built-in test runner). */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { DEFAULT_POSITION, isScheduled, matchesSlot, pickBanner, targetsPage } from './banners.ts'
import type { Banner } from './types.ts'

const TODAY = '2027-03-10'
const none = { events: [], segments: [], states: [], cities: [], guides: [] }

function banner(over: Partial<Banner> = {}): Banner {
  return {
    id: 'b',
    name: 'b',
    kind: 'text',
    wordmark: 'W',
    headline: 'H',
    body: '',
    buttonLabel: '',
    linkUrl: null,
    newTab: false,
    showLabel: true,
    active: true,
    startDate: null,
    endDate: null,
    priority: 0,
    createdAt: '2026-12-01T00:00:00.000Z',
    pages: ['home'],
    targets: none,
    position: 'default',
    ...over,
  } as Banner
}

test('date window includes both days; empty dates are open-ended', () => {
  assert.equal(isScheduled({ startDate: null, endDate: null }, TODAY), true)
  assert.equal(isScheduled({ startDate: TODAY, endDate: TODAY }, TODAY), true)
  assert.equal(isScheduled({ startDate: '2027-03-11', endDate: null }, TODAY), false)
  assert.equal(isScheduled({ startDate: null, endDate: '2027-03-09' }, TODAY), false)
})

test('page types, or only the picked items when there are any', () => {
  const all = banner({ pages: ['event'] })
  assert.equal(targetsPage(all, 'event', { eventId: '1' }), true)
  assert.equal(targetsPage(all, 'home'), false)

  // Picking SRC narrows it to SRC's page, even though Home and Event pages are ticked.
  const src = banner({ pages: ['home', 'event'], targets: { ...none, events: ['7'] } })
  assert.equal(targetsPage(src, 'event', { eventId: '7' }), true)
  assert.equal(targetsPage(src, 'event', { eventId: '8' }), false)
  assert.equal(targetsPage(src, 'home'), false)

  // Items work without ticking a page type; each kind matches its own pages only.
  const tx = banner({ pages: [], targets: { ...none, states: ['tx'] } })
  assert.equal(targetsPage(tx, 'state', { stateId: 'tx' }), true)
  assert.equal(targetsPage(tx, 'event', { eventId: '1', stateId: 'tx' }), false)
})

test('"Design default" follows the design spot per page type', () => {
  const b = banner({ pages: ['home', 'segment', 'event'] })
  assert.equal(matchesSlot(b, 'home', 'mid-page', {}, TODAY), true)
  assert.equal(matchesSlot(b, 'home', 'above-footer', {}, TODAY), false)
  assert.equal(matchesSlot(b, 'segment', 'above-footer', { segmentId: '1' }, TODAY), true)
  assert.equal(matchesSlot(b, 'event', 'event-sidebar', { eventId: '1' }, TODAY), true)
  assert.equal(DEFAULT_POSITION.calendar, 'above-footer')

  const top = banner({ position: 'below-hero' })
  assert.equal(matchesSlot(top, 'home', 'below-hero', {}, TODAY), true)
  assert.equal(matchesSlot(top, 'home', 'mid-page', {}, TODAY), false)
})

test('inactive, expired and future banners never show', () => {
  for (const b of [
    banner({ active: false }),
    banner({ endDate: '2027-01-01' }),
    banner({ startDate: '2027-06-01' }),
  ])
    assert.equal(pickBanner([b], { page: 'home', position: 'mid-page' }, { today: TODAY }), null)
})

test('highest priority wins, then the newest; random picks among the fits', () => {
  const low = banner({ id: 'low', priority: 1 })
  const high = banner({ id: 'high', priority: 5 })
  const newer = banner({ id: 'newer', priority: 5, createdAt: '2026-12-03T00:00:00.000Z' })
  const other = banner({ id: 'other', priority: 99, pages: ['calendar'] })
  const slot = { page: 'home', position: 'mid-page' } as const
  assert.equal(pickBanner([low, high, other], slot, { today: TODAY })?.id, 'high')
  assert.equal(pickBanner([low, high, newer], slot, { today: TODAY })?.id, 'newer')
  const random = (n: number) => () => n
  const opts = { today: TODAY, rotation: 'random' } as const
  assert.equal(pickBanner([low, high, other], slot, { ...opts, random: random(0) })?.id, 'low')
  assert.equal(pickBanner([low, high, other], slot, { ...opts, random: random(0.99) })?.id, 'high')
  assert.equal(pickBanner([], slot, { today: TODAY }), null)
})
