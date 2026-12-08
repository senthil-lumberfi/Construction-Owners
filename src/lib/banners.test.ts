/** Run with `npm test` (Node's built-in test runner). */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  assignBanners,
  clampWeight,
  fitsSpot,
  homeSpotBanners,
  isScheduled,
  pickWeighted,
} from './banners.ts'
import type { Banner, BannerImage } from './types.ts'

const TODAY = '2027-03-10'
const IMG: BannerImage = { url: '/x.png', width: 1180, height: 200 }

function text(id: string, weight = 1): Banner {
  return {
    id,
    kind: 'text',
    wordmark: 'W',
    headline: id,
    body: '',
    buttonLabel: '',
    linkUrl: null,
    newTab: false,
    showLabel: true,
    startDate: null,
    endDate: null,
    weight,
  }
}

function image(id: string, sidebar: boolean, weight = 1): Banner {
  return {
    ...text(id, weight),
    kind: 'image',
    wideImage: IMG,
    sidebarImage: sidebar ? { url: '/s.png', width: 600, height: 500 } : null,
    alt: id,
  } as Banner
}

/** Repeatable "random" numbers (mulberry32). */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

test('date window includes both days; empty dates are open-ended', () => {
  assert.equal(isScheduled({ startDate: null, endDate: null }, TODAY), true)
  assert.equal(isScheduled({ startDate: TODAY, endDate: TODAY }, TODAY), true)
  assert.equal(isScheduled({ startDate: '2027-03-11', endDate: null }, TODAY), false)
  assert.equal(isScheduled({ startDate: null, endDate: '2027-03-09' }, TODAY), false)
})

test('narrow spots take text ads and image banners with a sidebar image', () => {
  assert.equal(fitsSpot(text('t'), 'narrow'), true)
  assert.equal(fitsSpot(image('a', true), 'narrow'), true)
  assert.equal(fitsSpot(image('b', false), 'narrow'), false)
  assert.equal(fitsSpot(image('b', false), 'wide'), true)
})

test('weights are whole numbers from 1 to 5', () => {
  assert.equal(clampWeight(null), 1)
  assert.equal(clampWeight(0), 1)
  assert.equal(clampWeight(2.4), 2)
  assert.equal(clampWeight(9), 5)
})

test('weighted pick follows the weights', () => {
  assert.equal(pickWeighted([]), null)
  const items = [text('w1', 1), text('w2', 2), text('w5', 5)]
  const random = seeded(7)
  const counts: Record<string, number> = { w1: 0, w2: 0, w5: 0 }
  const runs = 80_000
  for (let i = 0; i < runs; i++) counts[pickWeighted(items, random)!.id]++
  for (const [id, w] of [
    ['w1', 1],
    ['w2', 2],
    ['w5', 5],
  ] as const) {
    assert.ok(Math.abs(counts[id] / runs - w / 8) < 0.01, `${id}: ${counts[id]}`)
  }
  // The edges of the range.
  assert.equal(pickWeighted(items, () => 0)!.id, 'w1')
  assert.equal(pickWeighted(items, () => 0.999999)!.id, 'w5')
})

test('one page never repeats a banner; extra spots stay empty', () => {
  const random = seeded(3)
  const banners = [text('a'), text('b', 3), image('c', true, 2)]
  for (let i = 0; i < 2_000; i++) {
    const picks = assignBanners(['wide', 'narrow', 'wide'], banners, random)
    const ids = picks.map((p) => p?.id)
    assert.equal(new Set(ids).size, 3, ids.join())
  }
  assert.deepEqual(
    assignBanners(['narrow', 'wide'], [text('only')], random).map((p) => p?.id ?? null),
    ['only', null],
  )
  assert.deepEqual(assignBanners(['wide', 'wide'], [], random), [null, null])
})

test('the sidebar gets a banner that fits it, even when a wide spot comes first', () => {
  const random = seeded(11)
  const wideOnly = image('wide-only', false, 5)
  const fits = text('fits', 1)
  for (let i = 0; i < 500; i++) {
    const [wide, narrow] = assignBanners(['wide', 'narrow'], [wideOnly, fits], random)
    assert.equal(narrow?.id, 'fits')
    assert.equal(wide?.id, 'wide-only')
  }
  // Only a wide image: the sidebar stays empty.
  assert.deepEqual(
    assignBanners(['narrow'], [wideOnly], random).map((p) => p?.id ?? null),
    [null],
  )
})

const ids = (list: Banner[]) => list.map((b) => b.id)

test('homeSpotBanners: live Home banners only, never site-wide ones alongside', () => {
  const spot = homeSpotBanners([text('home-1'), image('home-2', true)], [text('s1')], true)
  assert.deepEqual(ids(spot.wide), ['home-1', 'home-2'])
  assert.deepEqual(ids(spot.narrow), ['home-1', 'home-2'])
})

test('homeSpotBanners: no Home banner, fallback on → site-wide banners that fit', () => {
  const spot = homeSpotBanners([], [text('s1'), image('s2', false)], true)
  assert.deepEqual(ids(spot.wide), ['s1', 's2'])
  assert.deepEqual(ids(spot.narrow), ['s1'])
})

test('homeSpotBanners: no Home banner, fallback off → nothing', () => {
  const spot = homeSpotBanners([], [text('s1')], false)
  assert.deepEqual(spot, { wide: [], narrow: [] })
})

test('homeSpotBanners: falls back per shape (image Home banner without a mobile image)', () => {
  const site = [text('s1'), image('s2', false)]
  const on = homeSpotBanners([image('home-1', false)], site, true)
  assert.deepEqual(ids(on.wide), ['home-1'])
  assert.deepEqual(ids(on.narrow), ['s1'])
  const off = homeSpotBanners([image('home-1', false)], site, false)
  assert.deepEqual(ids(off.wide), ['home-1'])
  assert.deepEqual(off.narrow, [])
})
