import assert from 'node:assert/strict'
import { test } from 'node:test'

import { canadaCopyData, canadaSlug } from './canada-copy.ts'

const us = {
  id: 12,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
  _status: 'published',
  name: 'World of Concrete',
  slug: 'world-of-concrete',
  availableIn: ['us', 'ca'],
  startDate: '2027-01-19T00:00:00.000Z',
  city: 3,
  segment: 5,
  featured: true,
  featuredOrder: 1,
  deleteAttendeeData: false,
  news: [{ id: 'a1', date: 'Jan 2027', tag: 'News', title: 'Hello', excerpt: 'Hi', url: null }],
  videos: [{ id: 'v1', title: 'Floor', who: 'Host', duration: '2:00', embedUrl: 'x' }],
  gallery: [{ id: 'g1', image: 9, caption: 'Hall', highlight: false }],
  showOn: { gallery: { us: true, ca: false } },
  meta: { title: 'T', description: 'D', image: 4, canonicalURL: 'https://x/events/a' },
}

test('the Canada copy is a Canada-only draft with a -canada slug', () => {
  const d = canadaCopyData(us)
  assert.deepEqual(d.availableIn, ['ca'])
  assert.equal(d._status, 'draft')
  assert.equal(d.slug, 'world-of-concrete-canada')
  assert.equal(d.name, 'World of Concrete')
  assert.equal(d.startDate, us.startDate)
  assert.equal(d.city, 3)
})

test('no gallery, no featured flag, no ids, no custom canonical', () => {
  const d = canadaCopyData(us)
  assert.deepEqual(d.gallery, [])
  assert.equal(d.featured, false)
  assert.equal('featuredOrder' in d, false)
  assert.equal('id' in d, false)
  assert.equal('createdAt' in d, false)
  assert.equal((d.news as { id?: string }[])[0].id, undefined)
  assert.equal((d.news as { title: string }[])[0].title, 'Hello')
  assert.equal((d.videos as { id?: string }[])[0].id, undefined)
  assert.deepEqual(d.meta, { title: 'T', description: 'D', image: 4 })
  assert.deepEqual(d.showOn, us.showOn)
})

test('copying a copy does not stack -canada', () => {
  assert.equal(canadaSlug('expo'), 'expo-canada')
  assert.equal(canadaSlug('expo-canada'), 'expo-canada')
  assert.equal(canadaSlug('expo-canada-2'), 'expo-canada')
})
