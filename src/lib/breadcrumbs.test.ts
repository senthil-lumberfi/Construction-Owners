/** Run with `npm test` (Node's built-in test runner). */
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'

import {
  INDEX_PAGES,
  absoluteUrl,
  breadcrumbListJsonLd,
  getBreadcrumbs,
  type Crumb,
} from './breadcrumbs.ts'

const BASE = 'https://construction-events.vercel.app'
const names = (c: Crumb[]) => c.map((x) => x.name)
const urls = (c: Crumb[]) => c.map((x) => x.url)

const event = { name: 'World of Concrete 2027', slug: 'world-of-concrete' }
const segment = { label: 'Roofing and exteriors', slug: 'roofing-and-exteriors' }
const state = { name: 'Nevada', slug: 'nevada' }
const city = { name: 'Las Vegas', slug: 'las-vegas', region: state }
const month = { name: 'January', slug: 'january', year: 2027 }
const guide = { title: 'Top 10 must-attend events', slug: 'must-attend-2027' }

test('index pages listed as existing are exactly the ones in the app', () => {
  for (const [key, page] of Object.entries(INDEX_PAGES)) {
    const exists = existsSync(`src/app/(frontend)/[locale]${page.path}/page.tsx`)
    assert.equal(page.exists, exists, `${key}: ${page.path}`)
  }
})

test('no trail on home, 404 and unsubscribe', () => {
  assert.deepEqual(getBreadcrumbs('home'), [])
  assert.deepEqual(getBreadcrumbs('notFound'), [])
  assert.deepEqual(getBreadcrumbs('unsubscribe'), [])
  assert.equal(breadcrumbListJsonLd([], BASE), null)
})

test('every page type: names and paths', () => {
  const cases: [Crumb[], string[], string[]][] = [
    [getBreadcrumbs('events'), ['Home', 'Events'], ['/', '/events']],
    [getBreadcrumbs('calendar'), ['Home', 'Calendar'], ['/', '/calendar']],
    [getBreadcrumbs('myEvents'), ['Home', 'My events'], ['/', '/my-events']],
    [
      getBreadcrumbs('event', event),
      ['Home', 'Events', 'World of Concrete 2027'],
      ['/', '/events', '/events/world-of-concrete'],
    ],
    // No /segments, /states or /guides page: those middle crumbs are skipped.
    [
      getBreadcrumbs('segment', segment),
      ['Home', 'Roofing and exteriors'],
      ['/', '/segments/roofing-and-exteriors'],
    ],
    [getBreadcrumbs('state', state), ['Home', 'Nevada'], ['/', '/states/nevada']],
    [
      getBreadcrumbs('city', city),
      ['Home', 'Nevada', 'Las Vegas'],
      ['/', '/states/nevada', '/cities/las-vegas'],
    ],
    [
      getBreadcrumbs('month', month),
      ['Home', 'Calendar', 'January 2027'],
      ['/', '/calendar', '/months/january'],
    ],
    [
      getBreadcrumbs('guide', guide),
      ['Home', 'Top 10 must-attend events'],
      ['/', '/guides/must-attend-2027'],
    ],
  ]
  for (const [trail, n, u] of cases) {
    assert.deepEqual(names(trail), n)
    assert.deepEqual(urls(trail), u)
  }
})

test('no crumb links to a page that does not exist', () => {
  const missing = Object.values(INDEX_PAGES)
    .filter((p) => !p.exists)
    .map((p) => p.path)
  const all = [
    getBreadcrumbs('events'),
    getBreadcrumbs('calendar'),
    getBreadcrumbs('event', event),
    getBreadcrumbs('segment', segment),
    getBreadcrumbs('state', state),
    getBreadcrumbs('city', city),
    getBreadcrumbs('month', month),
    getBreadcrumbs('guide', guide),
  ].flat()
  for (const c of all) assert.ok(!missing.includes(c.url), c.url)
})

test('BreadcrumbList: positions from 1, absolute canonical URLs, same names', () => {
  const trail = getBreadcrumbs('city', city)
  const ld = breadcrumbListJsonLd(trail, `${BASE}/`)!
  assert.equal(ld['@context'], 'https://schema.org')
  assert.equal(ld['@type'], 'BreadcrumbList')
  assert.deepEqual(ld.itemListElement, [
    { '@type': 'ListItem', position: 1, name: 'Home', item: BASE },
    { '@type': 'ListItem', position: 2, name: 'Nevada', item: `${BASE}/states/nevada` },
    { '@type': 'ListItem', position: 3, name: 'Las Vegas', item: `${BASE}/cities/las-vegas` },
  ])
  // Survives a JSON round trip unchanged (what the page prints).
  assert.deepEqual(JSON.parse(JSON.stringify(ld)), ld)
})

test('absolute URLs: no trailing slash, no query string, home matches its canonical', () => {
  assert.equal(absoluteUrl('/', BASE), BASE)
  assert.equal(absoluteUrl('/', `${BASE}/`), BASE)
  assert.equal(absoluteUrl('/events/', BASE), `${BASE}/events`)
  assert.equal(absoluteUrl('/events?q=roof#x', BASE), `${BASE}/events`)
})

test('locale: Canadian trails live under /ca with its own labels', () => {
  assert.deepEqual(urls(getBreadcrumbs('event', event, 'ca')), [
    '/ca',
    '/ca/events',
    '/ca/events/world-of-concrete',
  ])
  assert.equal(absoluteUrl('/ca', BASE), `${BASE}/ca`)
  assert.deepEqual(
    names(getBreadcrumbs('event', event)),
    names(getBreadcrumbs('event', event, 'us')),
  )
})

test('locale: Canadian provinces and their cities use /ca/provinces', () => {
  const ontario = { name: 'Ontario', slug: 'ontario' }
  const toronto = { name: 'Toronto', slug: 'toronto', region: ontario }
  assert.deepEqual(urls(getBreadcrumbs('state', ontario, 'ca')), ['/ca', '/ca/provinces/ontario'])
  assert.deepEqual(urls(getBreadcrumbs('city', toronto, 'ca')), [
    '/ca',
    '/ca/provinces/ontario',
    '/ca/cities/toronto',
  ])
  assert.deepEqual(names(getBreadcrumbs('city', toronto, 'ca')), ['Home', 'Ontario', 'Toronto'])
  assert.deepEqual(urls(getBreadcrumbs('calendar', undefined, 'ca')), ['/ca', '/ca/calendar'])
})

test('form pages: Home, then the page, on each site', () => {
  assert.deepEqual(names(getBreadcrumbs('submitEvent')), ['Home', 'Submit your event'])
  assert.deepEqual(urls(getBreadcrumbs('submitEvent')), ['/', '/submit-event'])
  assert.deepEqual(urls(getBreadcrumbs('mediaPartner', undefined, 'ca')), [
    '/ca',
    '/ca/media-partner',
  ])
})

test('names are trimmed', () => {
  assert.deepEqual(names(getBreadcrumbs('guide', { title: '  Canada  ', slug: 'canada' })), [
    'Home',
    'Canada',
  ])
})
