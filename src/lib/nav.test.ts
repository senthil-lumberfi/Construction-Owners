import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  DEFAULT_AUTO_COLUMN,
  columnItems,
  copyrightLine,
  resolveHref,
  toNavLinks,
  validateLinkUrl,
  type ColumnItem,
} from './nav.ts'

test('validateLinkUrl: site paths and full links pass, the rest explain what to type', () => {
  for (const ok of [
    '/events',
    '/ca/provinces/ontario',
    'https://www.constructionowners.com/privacy',
    'http://example.com',
    'mailto:events@example.com',
    'tel:+15551234567',
  ]) {
    assert.equal(validateLinkUrl(ok), true, ok)
  }
  for (const bad of [
    '',
    '   ',
    null,
    'events',
    'www.example.com',
    '//evil.com',
    'https://localhost',
    'javascript:alert(1)',
    '/a b',
  ]) {
    assert.equal(typeof validateLinkUrl(bad), 'string', String(bad))
  }
})

test('resolveHref: site paths get the Canada prefix and path words, other links are unchanged', () => {
  assert.deepEqual(resolveHref('/events', 'us'), { href: '/events', external: false })
  assert.deepEqual(resolveHref('/events', 'ca'), { href: '/ca/events', external: false })
  assert.deepEqual(resolveHref('/states/ontario', 'ca'), {
    href: '/ca/provinces/ontario',
    external: false,
  })
  assert.deepEqual(resolveHref('/ca/events', 'ca'), { href: '/ca/events', external: false })
  assert.deepEqual(resolveHref('/', 'ca'), { href: '/ca', external: false })
  assert.deepEqual(resolveHref('https://x.com/a', 'ca'), {
    href: 'https://x.com/a',
    external: true,
  })
})

test('toNavLinks: pages per site, custom URLs, and incomplete links left out', () => {
  const rows = [
    { label: 'Explore', linkType: 'page', page: 'home' },
    { label: 'All events', linkType: 'page', page: 'events', newTab: true },
    { label: 'Blog', linkType: 'custom', url: 'https://blog.example.com' },
    { label: 'Roofing', linkType: 'custom', url: '/segments/roofing' },
    { label: '', linkType: 'page', page: 'calendar' },
    { label: 'No page', linkType: 'page', page: null },
    { label: 'Bad URL', linkType: 'custom', url: 'not a link' },
    // Footer links have no link type: always a URL.
    { label: 'Privacy', url: '/privacy' },
  ]
  assert.deepEqual(toNavLinks(rows, 'ca'), [
    { label: 'Explore', href: '/ca', newTab: false, external: false },
    { label: 'All events', href: '/ca/events', newTab: true, external: false },
    { label: 'Blog', href: 'https://blog.example.com', newTab: false, external: true },
    { label: 'Roofing', href: '/ca/segments/roofing', newTab: false, external: false },
    { label: 'Privacy', href: '/ca/privacy', newTab: false, external: false },
  ])
  assert.equal(toNavLinks(rows, 'us')[0].href, '/')
  assert.deepEqual(toNavLinks(null, 'us'), [])
})

test('copyrightLine replaces {year}', () => {
  assert.equal(copyrightLine('© {year} Construction Owners', 2027), '© 2027 Construction Owners')
  assert.equal(copyrightLine(null, 2027), '')
})

const items: ColumnItem[] = [
  { id: '1', name: 'Texas', events: 3 },
  { id: '2', name: 'Alberta', events: 9 },
  { id: '3', name: 'Nevada', events: 1 },
  { id: '4', name: 'Florida', events: 9 },
]
const ids = (list: ColumnItem[]) => list.map((i) => i.id)

test('columnItems: site order by default, new items included', () => {
  assert.deepEqual(ids(columnItems(items, DEFAULT_AUTO_COLUMN)), ['1', '2', '3', '4'])
})

test('columnItems: sort A–Z or by most events (ties keep the site order)', () => {
  assert.deepEqual(ids(columnItems(items, { ...DEFAULT_AUTO_COLUMN, sort: 'az' })), [
    '2',
    '4',
    '3',
    '1',
  ])
  assert.deepEqual(ids(columnItems(items, { ...DEFAULT_AUTO_COLUMN, sort: 'events' })), [
    '2',
    '4',
    '1',
    '3',
  ])
})

test('columnItems: pinned first in their order, hidden left out, then cut to the maximum', () => {
  const s = { ...DEFAULT_AUTO_COLUMN, pin: ['3', '9', '1'], hide: ['2'], maxItems: 3 }
  // '9' isn't on the site: skipped.
  assert.deepEqual(ids(columnItems(items, s)), ['3', '1', '4'])
  // Hidden wins over pinned.
  assert.deepEqual(ids(columnItems(items, { ...s, hide: ['3'], maxItems: null })), ['1', '2', '4'])
})

test('columnItems: a hidden column lists nothing', () => {
  assert.deepEqual(columnItems(items, { ...DEFAULT_AUTO_COLUMN, show: false }), [])
})
